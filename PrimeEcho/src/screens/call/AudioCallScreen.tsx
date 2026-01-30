/**
 * Audio Call Screen
 * Full-screen audio call interface with user profile and WebRTC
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

type AudioCallScreenRouteProp = RouteProp<RootStackParamList, 'AudioCall'>;
type AudioCallScreenNavProp = StackNavigationProp<RootStackParamList, 'AudioCall'>;

export const AudioCallScreen: React.FC = () => {
  const navigation = useNavigation<AudioCallScreenNavProp>();
  const route = useRoute<AudioCallScreenRouteProp>();
  const scheme = useColorScheme();
  const isDark = scheme === 'dark';
  
  const { user } = route.params;
  const [isMuted, setIsMuted] = useState(false);
  const [isSpeakerOn, setIsSpeakerOn] = useState(false);
  const [callDuration, setCallDuration] = useState(0);
  const [callStatus, setCallStatus] = useState<'connecting' | 'ringing' | 'active' | 'ended'>('ringing');
  const [localStream, setLocalStream] = useState<any>(null);
  const [remoteStream, setRemoteStream] = useState<any>(null);
  const [callId, setCallId] = useState<string | null>(route.params?.callId ?? null);
  
  const peerConnectionRef = useRef<RTCPeerConnection | null>(null);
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
          PermissionsAndroid.PERMISSIONS.RECORD_AUDIO,
        ]);
        if (granted['android.permission.RECORD_AUDIO'] !== PermissionsAndroid.RESULTS.GRANTED) {
          Alert.alert('Permission Required', 'Microphone permission is required for audio calls');
          return false;
        }
      } catch (err) {
        console.warn(err);
        return false;
      }
    }
    return true;
  };

  const initializeWebRTC = async () => {
    const hasPermission = await requestPermissions();
    if (!hasPermission) return;

    try {
      // Get user media (audio only)
      const stream = await mediaDevices.getUserMedia({
        audio: true,
        video: false,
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

        // Add local tracks to peer connection
        stream.getTracks().forEach((track: any) => {
          pc.addTrack(track, stream);
        });

        // Handle ICE candidates
        (pc as any).onicecandidate = (event: any) => {
          if (event && event.candidate) {
            console.log('ICE candidate:', event.candidate);
            // In production, send ICE candidate to signaling server
          }
        };

        // Handle remote stream
        (pc as any).ontrack = (event: any) => {
          if (event.streams && event.streams[0]) {
            setRemoteStream(event.streams[0]);
          }
        };

        // Handle connection state changes - only show "active" and start timer when peer actually connects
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

        // Initiate call via API so backend has a call and returns callId for end-call
        (async () => {
          try {
            setCallStatus('connecting');
            const offer = await pc.createOffer();
            await pc.setLocalDescription(offer);
            await new Promise<void>(r => setTimeout(r, 800));
            const sdp = pc.localDescription?.sdp ?? '';
            const response = await callService.initiateCall(
              user.id,
              { ice: sdp, rtmp: 'rtmp_' + Date.now() },
              'audio'
            );
            if (response.callId) setCallId(response.callId);
            setCallStatus('ringing');
          } catch (e) {
            console.warn('Initiate audio call:', e);
          }
        })();
      }
    } catch (error: any) {
      console.error('WebRTC initialization error:', error);
      Alert.alert('Error', 'Failed to initialize audio call. Please try again.');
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

  const handleSpeaker = () => {
    Haptics.trigger('impactLight');
    setIsSpeakerOn(!isSpeakerOn);
  };

  const isRinging = callStatus === 'ringing';

  return (
    <View style={[styles.container, { backgroundColor: isDark ? colors.dark.background : colors.light.background }]}>
      <RingbackPlayer isPlaying={isRinging} />
      <SafeAreaView style={styles.safeArea} edges={['top', 'bottom']}>
        <Animated.View
          style={[
            styles.content,
            {
              opacity: fadeAnim,
            },
          ]}
        >
          {/* User Profile Section */}
          <View style={styles.profileSection}>
            <Animated.View
              style={[
                styles.avatarContainer,
                {
                  transform: [{ scale: pulseAnim }],
                },
              ]}
            >
              {user.avatar ? (
                <Image source={{ uri: user.avatar }} style={styles.avatar} />
              ) : (
                <View style={[styles.avatarPlaceholder, { backgroundColor: isDark ? colors.neutral[800] : colors.neutral[200] }]}>
                  <Icon name="person" size={80} color={isDark ? colors.neutral[400] : colors.neutral[600]} />
                </View>
              )}
              {callStatus === 'ringing' && (
                <View style={styles.ringingIndicator}>
                  <Animated.View
                    style={[
                      styles.ringingPulse,
                      {
                        transform: [{ scale: pulseAnim }],
                      },
                    ]}
                  />
                </View>
              )}
            </Animated.View>

            <Text style={[styles.userName, { color: isDark ? colors.dark.text : colors.light.text }]}>
              {user.name}
            </Text>
            
            {user.verified && (
              <View style={styles.verifiedBadge}>
                <Icon name="checkmark-circle" size={20} color={colors.info[500]} />
                <Text style={styles.verifiedText}>Verified</Text>
              </View>
            )}

            <View style={styles.statusContainer}>
              {callStatus === 'ringing' && (
                <Text style={[styles.statusText, { color: isDark ? colors.neutral[400] : colors.neutral[600] }]}>
                  Ringing...
                </Text>
              )}
              {callStatus === 'connecting' && (
                <Text style={[styles.statusText, { color: isDark ? colors.neutral[400] : colors.neutral[600] }]}>
                  Connecting...
                </Text>
              )}
              {callStatus === 'active' && (
                <Text style={[styles.statusText, { color: isDark ? colors.neutral[400] : colors.neutral[600] }]}>
                  {formatTime(callDuration)}
                </Text>
              )}
            </View>
          </View>

          {/* Call Controls */}
          <View style={styles.controlsContainer}>
            <TouchableOpacity
              style={[
                styles.controlButton,
                isMuted && styles.controlButtonActive,
                { backgroundColor: isDark ? colors.dark.surface : colors.neutral[100] },
              ]}
              onPress={handleMute}
              activeOpacity={0.7}
            >
              <Icon
                name={isMuted ? 'mic-off' : 'mic'}
                size={28}
                color={isMuted ? colors.error[500] : (isDark ? colors.dark.text : colors.light.text)}
              />
            </TouchableOpacity>

            <TouchableOpacity
              style={[
                styles.controlButton,
                isSpeakerOn && styles.controlButtonActive,
                { backgroundColor: isDark ? colors.dark.surface : colors.neutral[100] },
              ]}
              onPress={handleSpeaker}
              activeOpacity={0.7}
            >
              <Icon
                name={isSpeakerOn ? 'volume-high' : 'volume-low'}
                size={28}
                color={isSpeakerOn ? colors.accent.teal : (isDark ? colors.dark.text : colors.light.text)}
              />
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.endCallButton}
              onPress={handleEndCall}
              activeOpacity={0.8}
            >
              <Icon name="call" size={32} color={colors.neutral.white} />
            </TouchableOpacity>
          </View>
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
  content: {
    flex: 1,
    justifyContent: 'space-between',
    paddingVertical: spacing[8],
  },
  profileSection: {
    alignItems: 'center',
    paddingHorizontal: spacing[6],
  },
  avatarContainer: {
    width: 200,
    height: 200,
    borderRadius: borderRadius.full,
    marginBottom: spacing[6],
    position: 'relative',
    ...shadows.xl,
  },
  avatar: {
    width: '100%',
    height: '100%',
    borderRadius: borderRadius.full,
  },
  avatarPlaceholder: {
    width: '100%',
    height: '100%',
    borderRadius: borderRadius.full,
    alignItems: 'center',
    justifyContent: 'center',
  },
  ringingIndicator: {
    ...StyleSheet.absoluteFillObject,
    borderRadius: borderRadius.full,
    borderWidth: 3,
    borderColor: colors.accent.teal,
    opacity: 0.3,
  },
  ringingPulse: {
    ...StyleSheet.absoluteFillObject,
    borderRadius: borderRadius.full,
    backgroundColor: colors.accent.teal,
    opacity: 0.2,
  },
  userName: {
    ...typography.styles.h2,
    fontWeight: '800',
    marginBottom: spacing[2],
    textAlign: 'center',
  },
  verifiedBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing[1],
    marginBottom: spacing[4],
  },
  verifiedText: {
    ...typography.styles.bodySmall,
    color: colors.info[500],
    fontWeight: '600',
  },
  statusContainer: {
    marginTop: spacing[2],
  },
  statusText: {
    ...typography.styles.h6,
    fontWeight: '600',
    textAlign: 'center',
  },
  controlsContainer: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: spacing[6],
    paddingHorizontal: spacing[6],
  },
  controlButton: {
    width: 64,
    height: 64,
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
    width: 72,
    height: 72,
    borderRadius: borderRadius.full,
    backgroundColor: colors.error[500],
    alignItems: 'center',
    justifyContent: 'center',
    ...shadows.lg,
  },
});

