/**
 * Video Call Screen
 * Full-screen video call interface with user profile and video preview using WebRTC
 */

import React, { useState, useEffect, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Image,
  Animated,
  Dimensions,
  useColorScheme,
  Platform,
  PermissionsAndroid,
  Alert,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation, useRoute, RouteProp } from '@react-navigation/native';
import { StackNavigationProp } from '@react-navigation/stack';
import Icon from 'react-native-vector-icons/Ionicons';
import {
  RTCView,
  mediaDevices,
  RTCPeerConnection,
  RTCSessionDescription,
  RTCIceCandidate,
} from 'react-native-webrtc';
import { colors, typography, spacing, borderRadius, shadows } from '../../theme';
import * as Haptics from 'react-native-haptic-feedback';
import { RootStackParamList } from '../../navigation/AppNavigator';
import { callService } from '../../services';
import { RingbackPlayer } from './RingbackPlayer';

const { width, height } = Dimensions.get('window');

type VideoCallScreenRouteProp = RouteProp<RootStackParamList, 'VideoCall'>;
type VideoCallScreenNavProp = StackNavigationProp<RootStackParamList, 'VideoCall'>;

export const VideoCallScreen: React.FC = () => {
  const navigation = useNavigation<VideoCallScreenNavProp>();
  const route = useRoute<VideoCallScreenRouteProp>();
  const scheme = useColorScheme();
  const isDark = scheme === 'dark';
  
  const { user } = route.params;
  const [isMuted, setIsMuted] = useState(false);
  const [isVideoEnabled, setIsVideoEnabled] = useState(true);
  const [isSpeakerOn, setIsSpeakerOn] = useState(false);
  const [isCameraFlipped, setIsCameraFlipped] = useState(false);
  const [callDuration, setCallDuration] = useState(0);
  const [callStatus, setCallStatus] = useState<'connecting' | 'ringing' | 'active' | 'ended'>('ringing');
  const [localStream, setLocalStream] = useState<any>(null);
  const [remoteStream, setRemoteStream] = useState<any>(null);
  const [cameraType, setCameraType] = useState<'front' | 'back'>('front');
  const [callId, setCallId] = useState<string | null>(null);
  
  const peerConnectionRef = useRef<RTCPeerConnection | null>(null);
  const iceCandidatesRef = useRef<string[]>([]);
  const pulseAnim = useRef(new Animated.Value(1)).current;
  const fadeAnim = useRef(new Animated.Value(0)).current;

  const cleanup = () => {
    // Stop local stream tracks
    if (localStream) {
      localStream.getTracks().forEach((track: any) => {
        track.stop();
        track.release();
      });
      setLocalStream(null);
    }

    // Close peer connection
    if (peerConnectionRef.current) {
      peerConnectionRef.current.close();
      peerConnectionRef.current = null;
    }

    setRemoteStream(null);
  };

  const handleEndCall = () => {
    Haptics.trigger('impactMedium');
    setCallStatus('ended');
    cleanup();
    const idToEnd = callId ?? route.params?.callId;
    if (idToEnd) {
      callService.endCall(idToEnd).catch(() => {});
    }
    setTimeout(() => {
      navigation.goBack();
    }, 500);
  };

  const requestPermissions = async () => {
    if (Platform.OS === 'android') {
      try {
        const granted = await PermissionsAndroid.requestMultiple([
          PermissionsAndroid.PERMISSIONS.CAMERA,
          PermissionsAndroid.PERMISSIONS.RECORD_AUDIO,
        ]);
        if (
          granted['android.permission.CAMERA'] !== PermissionsAndroid.RESULTS.GRANTED ||
          granted['android.permission.RECORD_AUDIO'] !== PermissionsAndroid.RESULTS.GRANTED
        ) {
          Alert.alert('Permissions Required', 'Camera and microphone permissions are required for video calls');
          return false;
        }
      } catch (err) {
        console.warn(err);
        return false;
      }
    }
    return true;
  };

  const createAndSendOffer = async (pc: RTCPeerConnection, userId: string) => {
    try {
      setCallStatus('connecting');
      
      // Create offer
      const offer = await pc.createOffer();
      await pc.setLocalDescription(offer);

      // Wait a bit for ICE candidates to be gathered
      await new Promise<void>(resolve => setTimeout(() => resolve(), 1500));

      // Get the SDP from the local description (this includes ICE candidates)
      const localDescription = pc.localDescription;
      const sdpString = localDescription ? localDescription.sdp : '';
      
      // Collect ICE candidates as JSON string
      const iceCandidatesJson = JSON.stringify(iceCandidatesRef.current);
      
      // Use SDP as the ICE data (SDP contains all the ICE information)
      const iceData = sdpString || iceCandidatesJson;
      
      // Generate RTMP info (in production, this would come from your streaming service)
      const rtmpInfo = 'rtmp_' + Date.now() + '_' + Math.random().toString(36).substring(2, 11);

      // Send offer to API
      const response = await callService.initiateCall(
        userId,
        {
          ice: iceData,
          rtmp: rtmpInfo,
        },
        'video'
      );

      if (response.callId) {
        setCallId(response.callId);
      }

      // If we received an answer, set it as remote description (receiver already answered)
      if (response.answer && response.answer.ice) {
        try {
          const answerSdp = new RTCSessionDescription({
            type: 'answer',
            sdp: response.answer.ice,
          });
          await pc.setRemoteDescription(answerSdp);
        } catch (error) {
          console.error('Error setting remote description:', error);
        }
      } else {
        // No answer yet → caller hears ringback until receiver answers or rejects
        setCallStatus('ringing');
      }
    } catch (error: any) {
      console.error('Error creating/sending offer:', error);
      Alert.alert('Call Error', error.message || 'Failed to initiate call');
      handleEndCall();
    }
  };

  const initializeWebRTC = async () => {
    const hasPermission = await requestPermissions();
    if (!hasPermission) return;

    try {
      // Get user media (audio and video)
      const stream = await mediaDevices.getUserMedia({
        audio: true,
        video: {
          width: { min: 640, ideal: 1280 },
          height: { min: 480, ideal: 720 },
          frameRate: { min: 24, ideal: 30 },
          facingMode: cameraType === 'front' ? 'user' : 'environment',
        },
      });

      if (stream) {
        setLocalStream(stream);

        // Create RTCPeerConnection
        const configuration = {
          iceServers: [
            { urls: 'stun:stun.l.google.com:19302' },
            { urls: 'stun:stun1.l.google.com:19302' },
          ],
        };

        const pc = new RTCPeerConnection(configuration);
        peerConnectionRef.current = pc;
        iceCandidatesRef.current = []; // Reset ICE candidates

        // Add local tracks to peer connection
        stream.getTracks().forEach((track: any) => {
          pc.addTrack(track, stream);
        });

        // Handle ICE candidates
        (pc as any).onicecandidate = (event: any) => {
          if (event && event.candidate) {
            const candidateString = JSON.stringify(event.candidate);
            iceCandidatesRef.current.push(candidateString);
            console.log('ICE candidate:', event.candidate);
          }
        };

        // Handle remote stream
        (pc as any).ontrack = (event: any) => {
          if (event.streams && event.streams[0]) {
            setRemoteStream(event.streams[0]);
          }
        };

        // Handle connection state changes
        (pc as any).onconnectionstatechange = () => {
          const state = (pc as any).connectionState;
          console.log('Peer connection state:', state);
          if (state === 'connected') {
            setCallStatus('active');
          } else if (state === 'failed' || state === 'disconnected') {
            Alert.alert('Call Ended', 'The connection was lost');
            handleEndCall();
          }
        };

        // Create and send offer
        createAndSendOffer(pc, user.id);
      }
    } catch (error: any) {
      console.error('WebRTC initialization error:', error);
      Alert.alert('Error', 'Failed to initialize video call. Please try again.');
    }
  };

  useEffect(() => {
    // Pulse animation for call status
    Animated.loop(
      Animated.sequence([
        Animated.timing(pulseAnim, {
          toValue: 1.2,
          duration: 1000,
          useNativeDriver: true,
        }),
        Animated.timing(pulseAnim, {
          toValue: 1,
          duration: 1000,
          useNativeDriver: true,
        }),
      ])
    ).start();

    // Fade in animation
    Animated.timing(fadeAnim, {
      toValue: 1,
      duration: 300,
      useNativeDriver: true,
    }).start();

    // Initialize WebRTC
    initializeWebRTC();

    // Call duration timer
    const durationTimer = setInterval(() => {
      if (callStatus === 'active') {
        setCallDuration((prev) => prev + 1);
      }
    }, 1000);

    return () => {
      clearInterval(durationTimer);
      cleanup();
    };
  }, []);

  useEffect(() => {
    // Update duration timer when status changes
    if (callStatus === 'active') {
      const durationTimer = setInterval(() => {
        setCallDuration((prev) => prev + 1);
      }, 1000);
      return () => clearInterval(durationTimer);
    }
  }, [callStatus]);

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

  const handleMute = () => {
    Haptics.trigger('impactLight');
    const newMutedState = !isMuted;
    setIsMuted(newMutedState);
    
    // Update audio track if stream exists
    if (localStream) {
      const audioTracks = localStream.getAudioTracks();
      audioTracks.forEach((track: any) => {
        track.enabled = !newMutedState;
      });
    }
  };

  const handleVideo = () => {
    Haptics.trigger('impactLight');
    const newVideoState = !isVideoEnabled;
    setIsVideoEnabled(newVideoState);
    
    // Update video track if stream exists
    if (localStream) {
      const videoTracks = localStream.getVideoTracks();
      videoTracks.forEach((track: any) => {
        track.enabled = newVideoState;
      });
    }
  };

  const handleSpeaker = () => {
    Haptics.trigger('impactLight');
    setIsSpeakerOn(!isSpeakerOn);
  };

  const handleFlipCamera = async () => {
    Haptics.trigger('impactLight');
    const newCameraType = cameraType === 'front' ? 'back' : 'front';
    setCameraType(newCameraType);
    setIsCameraFlipped(!isCameraFlipped);
    
    // Reinitialize camera with new facing mode if stream is active
    if (localStream) {
      try {
        // Stop old video tracks only
        const videoTracks = localStream.getVideoTracks();
        videoTracks.forEach((track: any) => {
          track.stop();
          track.release();
        });

        // Get new video stream with different camera
        const newVideoStream = await mediaDevices.getUserMedia({
          video: {
            width: { min: 640, ideal: 1280 },
            height: { min: 480, ideal: 720 },
            frameRate: { min: 24, ideal: 30 },
            facingMode: newCameraType === 'front' ? 'user' : 'environment',
          },
        });

        if (newVideoStream) {
          // Add new video tracks to existing stream
          const newVideoTracks = newVideoStream.getVideoTracks();
          newVideoTracks.forEach((track: any) => {
            localStream.addTrack(track);
            // Update peer connection if exists
            if (peerConnectionRef.current) {
              peerConnectionRef.current.addTrack(track, localStream);
            }
          });

          setLocalStream(localStream);
        }
      } catch (error: any) {
        console.error('Error switching camera:', error);
        Alert.alert('Camera Error', 'Failed to switch camera. Please try again.');
      }
    }
  };

  const isRinging = callStatus === 'ringing';

  return (
    <View style={[styles.container, { backgroundColor: isDark ? colors.dark.background : colors.neutral.black }]}>
      <RingbackPlayer isPlaying={isRinging} />
      <SafeAreaView style={styles.safeArea} edges={['top', 'bottom']}>
        {/* Remote Video/User View */}
        <View style={styles.remoteVideoContainer}>
          {remoteStream && isVideoEnabled ? (
            <RTCView
              streamURL={remoteStream.toURL()}
              style={styles.remoteVideo}
              objectFit="cover"
            />
          ) : isVideoEnabled ? (
            <View style={styles.videoPlaceholder}>
              {user.avatar ? (
                <Image source={{ uri: user.avatar }} style={styles.videoBackground} />
              ) : (
                <View style={[styles.videoPlaceholderContent, { backgroundColor: isDark ? colors.neutral[800] : colors.neutral[700] }]}>
                  <Icon name="person" size={120} color={isDark ? colors.neutral[400] : colors.neutral[300]} />
                </View>
              )}
              <View style={styles.videoOverlay} />
            </View>
          ) : (
            <View style={[styles.videoDisabled, { backgroundColor: isDark ? colors.dark.surface : colors.neutral[900] }]}>
              {user.avatar ? (
                <Image source={{ uri: user.avatar }} style={styles.disabledAvatar} />
              ) : (
                <View style={[styles.avatarPlaceholder, { backgroundColor: isDark ? colors.neutral[800] : colors.neutral[700] }]}>
                  <Icon name="person" size={80} color={isDark ? colors.neutral[400] : colors.neutral[300]} />
                </View>
              )}
            </View>
          )}

          {/* User Profile Overlay */}
          <Animated.View
            style={[
              styles.profileOverlay,
              {
                opacity: fadeAnim,
              },
            ]}
          >
            <View style={styles.profileInfo}>
              <Text style={styles.userName}>{user.name}</Text>
              {user.verified && (
                <View style={styles.verifiedBadge}>
                  <Icon name="checkmark-circle" size={16} color={colors.info[500]} />
                </View>
              )}
              <View style={styles.statusContainer}>
                {callStatus === 'ringing' && (
                  <Animated.View
                    style={[
                      styles.statusIndicator,
                      {
                        transform: [{ scale: pulseAnim }],
                      },
                    ]}
                  >
                    <Text style={styles.statusText}>Ringing...</Text>
                  </Animated.View>
                )}
                {callStatus === 'connecting' && (
                  <Text style={styles.statusText}>Connecting...</Text>
                )}
                {callStatus === 'active' && (
                  <Text style={styles.statusText}>{formatTime(callDuration)}</Text>
                )}
              </View>
            </View>
          </Animated.View>

          {/* Local Video Preview (Small) */}
          <View style={styles.localVideoContainer}>
            {localStream && isVideoEnabled ? (
              <RTCView
                streamURL={localStream.toURL()}
                style={styles.localVideo}
                objectFit="cover"
                mirror={cameraType === 'front'}
              />
            ) : isVideoEnabled ? (
              <View style={styles.localVideo}>
                <View style={[styles.localVideoPlaceholder, { backgroundColor: isDark ? colors.dark.surface : colors.neutral[800] }]}>
                  <Icon name="videocam" size={24} color={colors.neutral.white} />
                </View>
              </View>
            ) : (
              <View style={[styles.localVideoDisabled, { backgroundColor: isDark ? colors.dark.surface : colors.neutral[800] }]}>
                <Icon name="videocam-off" size={24} color={colors.neutral.white} />
              </View>
            )}
          </View>
        </View>

        {/* Call Controls */}
        <Animated.View
          style={[
            styles.controlsContainer,
            {
              opacity: fadeAnim,
            },
          ]}
        >
          <TouchableOpacity
            style={[
              styles.controlButton,
              isMuted && styles.controlButtonActive,
              { backgroundColor: isDark ? 'rgba(255,255,255,0.2)' : 'rgba(0,0,0,0.3)' },
            ]}
            onPress={handleMute}
            activeOpacity={0.7}
          >
            <Icon
              name={isMuted ? 'mic-off' : 'mic'}
              size={24}
              color={isMuted ? colors.error[500] : colors.neutral.white}
            />
          </TouchableOpacity>

          <TouchableOpacity
            style={[
              styles.controlButton,
              !isVideoEnabled && styles.controlButtonActive,
              { backgroundColor: isDark ? 'rgba(255,255,255,0.2)' : 'rgba(0,0,0,0.3)' },
            ]}
            onPress={handleVideo}
            activeOpacity={0.7}
          >
            <Icon
              name={isVideoEnabled ? 'videocam' : 'videocam-off'}
              size={24}
              color={!isVideoEnabled ? colors.error[500] : colors.neutral.white}
            />
          </TouchableOpacity>

          <TouchableOpacity
            style={[
              styles.controlButton,
              isSpeakerOn && styles.controlButtonActive,
              { backgroundColor: isDark ? 'rgba(255,255,255,0.2)' : 'rgba(0,0,0,0.3)' },
            ]}
            onPress={handleSpeaker}
            activeOpacity={0.7}
          >
            <Icon
              name={isSpeakerOn ? 'volume-high' : 'volume-low'}
              size={24}
              color={isSpeakerOn ? colors.accent.teal : colors.neutral.white}
            />
          </TouchableOpacity>

          <TouchableOpacity
            style={[
              styles.controlButton,
              { backgroundColor: isDark ? 'rgba(255,255,255,0.2)' : 'rgba(0,0,0,0.3)' },
            ]}
            onPress={handleFlipCamera}
            activeOpacity={0.7}
          >
            <Icon name="camera-reverse" size={24} color={colors.neutral.white} />
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.endCallButton}
            onPress={handleEndCall}
            activeOpacity={0.8}
          >
            <Icon name="call" size={28} color={colors.neutral.white} />
          </TouchableOpacity>
        </Animated.View>
      </SafeAreaView>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  safeArea: {
    flex: 1,
  },
  remoteVideoContainer: {
    flex: 1,
    position: 'relative',
  },
  remoteVideo: {
    flex: 1,
    width: '100%',
    height: '100%',
  },
  videoPlaceholder: {
    flex: 1,
    position: 'relative',
  },
  videoBackground: {
    width: '100%',
    height: '100%',
    resizeMode: 'cover',
  },
  videoPlaceholderContent: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  videoOverlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(0, 0, 0, 0.3)',
  },
  videoDisabled: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  disabledAvatar: {
    width: 200,
    height: 200,
    borderRadius: borderRadius.full,
    opacity: 0.5,
  },
  avatarPlaceholder: {
    width: 200,
    height: 200,
    borderRadius: borderRadius.full,
    alignItems: 'center',
    justifyContent: 'center',
  },
  profileOverlay: {
    position: 'absolute',
    top: spacing[6],
    left: 0,
    right: 0,
    alignItems: 'center',
  },
  profileInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing[2],
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    paddingHorizontal: spacing[4],
    paddingVertical: spacing[2],
    borderRadius: borderRadius.full,
  },
  userName: {
    ...typography.styles.h6,
    color: colors.neutral.white,
    fontWeight: '700',
  },
  verifiedBadge: {
    marginLeft: spacing[1],
  },
  statusContainer: {
    marginLeft: spacing[2],
  },
  statusIndicator: {
    paddingHorizontal: spacing[2],
  },
  statusText: {
    ...typography.styles.bodySmall,
    color: colors.neutral.white,
    fontWeight: '600',
  },
  localVideoContainer: {
    position: 'absolute',
    top: spacing[4],
    right: spacing[4],
    width: 120,
    height: 160,
    borderRadius: borderRadius.lg,
    overflow: 'hidden',
    borderWidth: 2,
    borderColor: colors.neutral.white,
    ...shadows.lg,
  },
  localVideo: {
    flex: 1,
  },
  localVideoPlaceholder: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  localVideoDisabled: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  controlsContainer: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: spacing[4],
    paddingHorizontal: spacing[6],
    paddingBottom: spacing[6],
  },
  controlButton: {
    width: 56,
    height: 56,
    borderRadius: borderRadius.full,
    alignItems: 'center',
    justifyContent: 'center',
    ...shadows.md,
  },
  controlButtonActive: {
    borderWidth: 2,
    borderColor: colors.accent.teal,
  },
  endCallButton: {
    width: 64,
    height: 64,
    borderRadius: borderRadius.full,
    backgroundColor: colors.error[500],
    alignItems: 'center',
    justifyContent: 'center',
    ...shadows.lg,
  },
});

