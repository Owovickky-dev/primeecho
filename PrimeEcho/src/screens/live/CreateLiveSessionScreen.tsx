/**
 * Create Live Session Screen
 * Full-featured live streaming with camera, product upload, and auction functionality
 */

import React, { useState, useRef, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  TextInput,
  Image,
  Alert,
  ScrollView,
  Modal,
  Animated,
  Dimensions,
  Platform,
  PermissionsAndroid,
  Linking,
  KeyboardAvoidingView,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { LinearGradient } from 'react-native-linear-gradient';
import Icon from 'react-native-vector-icons/Ionicons';
import {
  RTCView,
  mediaDevices,
  RTCPeerConnection,
  RTCSessionDescription,
  RTCIceCandidate,
} from 'react-native-webrtc';
import { launchImageLibrary, launchCamera, type Asset } from 'react-native-image-picker';
import DateTimePicker from '@react-native-community/datetimepicker';
import { useNavigation } from '@react-navigation/native';
import { StackNavigationProp } from '@react-navigation/stack';
import { colors, typography, spacing, borderRadius, shadows } from '../../theme';
import { RootStackParamList } from '../../navigation/AppNavigator';
import * as Haptics from 'react-native-haptic-feedback';
import { streamService } from '../../services';

type CreateLiveSessionNavProp = StackNavigationProp<RootStackParamList>;

const { width, height } = Dimensions.get('window');

interface Bid {
  id: string;
  bidderName: string;
  amount: number;
  timestamp: number;
}

interface Product {
  id: string;
  name: string;
  price: number;
  image?: string;
  description?: string;
  isAuction: boolean;
  startingBid?: number;
  currentBid?: number;
  bids?: Bid[];
  highestBidder?: string;
}

export const CreateLiveSessionScreen: React.FC = () => {
  const navigation = useNavigation<CreateLiveSessionNavProp>();
  const [isLive, setIsLive] = useState(false);
  const [stream, setStream] = useState<any>(null);
  const [localStream, setLocalStream] = useState<any>(null);
  const [cameraType, setCameraType] = useState<'front' | 'back'>('front');
  const [isMuted, setIsMuted] = useState(false);
  const [isVideoEnabled, setIsVideoEnabled] = useState(true);
  
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [tagsInput, setTagsInput] = useState(''); // comma-separated tags for backend
  const [isScheduled, setIsScheduled] = useState(false);
  const [scheduledDate, setScheduledDate] = useState<Date>(() => {
    const d = new Date();
    d.setDate(d.getDate() + 1);
    d.setHours(18, 0, 0, 0);
    return d;
  });
  const [scheduledAt, setScheduledAt] = useState(''); // ISO string for API (synced from scheduledDate)
  const [showDateTimePicker, setShowDateTimePicker] = useState(false);
  const [products, setProducts] = useState<Product[]>([]);
  const [showProductModal, setShowProductModal] = useState(false);
  const [showAuctionDetails, setShowAuctionDetails] = useState(false);
  const [selectedAuctionProduct, setSelectedAuctionProduct] = useState<Product | null>(null);
  const [newProduct, setNewProduct] = useState({
    name: '',
    price: '',
    description: '',
    category: '',
    image: null as string | null,
  });
  const [viewerCount, setViewerCount] = useState(0);
  const [streamDuration, setStreamDuration] = useState(0);
  const [hasPermissions, setHasPermissions] = useState(false);
  const [isRequestingPermissions, setIsRequestingPermissions] = useState(false);
  const [peerConnection, setPeerConnection] = useState<RTCPeerConnection | null>(null);
  
  // Comments and notifications
  const [comments, setComments] = useState<Array<{ id: string; user: string; message: string; time: number; avatar?: string }>>([]);
  const [notifications, setNotifications] = useState<Array<{ id: string; type: 'bid' | 'comment'; message: string; time: number }>>([]);
  const [activeBidPopUps, setActiveBidPopUps] = useState<Array<{ id: string; bidderName: string; amount: number; productName: string; timestamp: number }>>([]);
 
  
  const streamTimer = useRef<ReturnType<typeof setInterval> | null>(null);
  const bidTimer = useRef<ReturnType<typeof setInterval> | null>(null);
  const commentIntervalRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const pulseAnim = useRef(new Animated.Value(1)).current;
  const peerConnectionRef = useRef<RTCPeerConnection | null>(null);

  const formatScheduledDateTime = (date: Date) =>
    date.toLocaleString(undefined, {
      dateStyle: 'medium',
      timeStyle: 'short',
    });

  const onScheduledDateTimeChange = (_event: any, date?: Date) => {
    if (Platform.OS === 'android') setShowDateTimePicker(false);
    if (date) {
      setScheduledDate(date);
      setScheduledAt(date.toISOString());
    }
  };

  useEffect(() => {
    if (isLive) {
      // Pulse animation for live indicator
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

      // Stream duration timer
      streamTimer.current = setInterval(() => {
        setStreamDuration((prev) => prev + 1);
      }, 1000);

      // Simulate three bids after 10 seconds
      const bidderNames = ['Sarah M.', 'John D.', 'Emma L.', 'Mike T.', 'Lisa K.', 'David R.', 'Anna B.', 'Chris P.'];
      
      // Trigger three bids after 10 seconds
      const threeBidsTimeout = setTimeout(() => {
        if (products.length > 0) {
          const randomProduct = products[Math.floor(Math.random() * products.length)];
          let currentPrice = randomProduct.isAuction && randomProduct.currentBid 
            ? randomProduct.currentBid 
            : randomProduct.price;

          // Get three unique bidder names
          const shuffledBidders = [...bidderNames].sort(() => Math.random() - 0.5);
          const threeBidders = shuffledBidders.slice(0, 3);

          // Place three bids in quick succession (1 second apart)
          threeBidders.forEach((bidderName, index) => {
            setTimeout(() => {
              // Increment bid amount for each subsequent bid
              currentPrice = currentPrice + (Math.random() * 10 + 5);
              
              // Create bid object
              const newBidObj: Bid = {
                id: `bid-${Date.now()}-${index}`,
                bidderName,
                amount: currentPrice,
                timestamp: Date.now(),
              };
              
              // Update product with new bid and add to bids array
              setProducts((prev) =>
                prev.map((p) => {
                  if (p.id === randomProduct.id) {
                    const existingBids = p.bids || [];
                    const updatedBids = [...existingBids, newBidObj].sort((a, b) => b.amount - a.amount);
                    return {
                      ...p,
                      currentBid: currentPrice,
                      isAuction: true,
                      startingBid: p.startingBid || p.price,
                      highestBidder: bidderName,
                      bids: updatedBids,
                    };
                  }
                  return p;
                })
              );

              // Show bidder pop-up (TikTok gift style)
              const bidPopUp = {
                id: `bid-popup-${Date.now()}-${index}`,
                bidderName,
                amount: currentPrice,
                productName: randomProduct.name,
                timestamp: Date.now(),
              };
              setActiveBidPopUps((prev) => [...prev, bidPopUp]);
              Haptics.trigger('impactMedium');
              
              // Remove pop-up after animation completes (4 seconds)
              setTimeout(() => {
                setActiveBidPopUps((prev) => prev.filter((p) => p.id !== bidPopUp.id));
              }, 4000);

              // Also add to notifications for sidebar
              const bidNotification = {
                id: `bid-${Date.now()}-${index}`,
                type: 'bid' as const,
                message: `${bidderName} bid $${currentPrice.toFixed(2)} on ${randomProduct.name}`,
                time: Date.now(),
              };
              setNotifications((prev) => [...prev, bidNotification]);
              
              // Remove notification after 4 seconds
              setTimeout(() => {
                setNotifications((prev) => prev.filter((n) => n.id !== bidNotification.id));
              }, 4000);
            }, index * 1000); // 1 second delay between each bid
          });
        }
      }, 10000); // Start after 10 seconds

      // Also keep random bids every 15 seconds for ongoing activity
      bidTimer.current = setInterval(() => {
        if (products.length > 0 && Math.random() > 0.6) { // 40% chance
          const randomProduct = products[Math.floor(Math.random() * products.length)];
          const currentPrice = randomProduct.isAuction && randomProduct.currentBid 
            ? randomProduct.currentBid 
            : randomProduct.price;
          const newBid = currentPrice + (Math.random() * 10 + 5);
          const bidderName = bidderNames[Math.floor(Math.random() * bidderNames.length)];
          
          // Create bid object
          const newBidObj: Bid = {
            id: `bid-${Date.now()}`,
            bidderName,
            amount: newBid,
            timestamp: Date.now(),
          };
          
          // Update product with new bid and add to bids array
          setProducts((prev) =>
            prev.map((p) => {
              if (p.id === randomProduct.id) {
                const existingBids = p.bids || [];
                return {
                  ...p,
                  currentBid: newBid,
                  isAuction: true,
                  startingBid: p.startingBid || p.price,
                  highestBidder: bidderName,
                  bids: [...existingBids, newBidObj].sort((a, b) => b.amount - a.amount), // Sort by highest first
                };
              }
              return p;
            })
          );

          // Show bidder pop-up (TikTok gift style)
          const bidPopUp = {
            id: `bid-popup-${Date.now()}`,
            bidderName,
            amount: newBid,
            productName: randomProduct.name,
            timestamp: Date.now(),
          };
          setActiveBidPopUps((prev) => [...prev, bidPopUp]);
          Haptics.trigger('impactMedium');
          
          // Remove pop-up after animation completes (4 seconds)
          setTimeout(() => {
            setActiveBidPopUps((prev) => prev.filter((p) => p.id !== bidPopUp.id));
          }, 4000);

          // Also add to notifications for sidebar
          const bidNotification = {
            id: `bid-${Date.now()}`,
            type: 'bid' as const,
            message: `${bidderName} bid $${newBid.toFixed(2)} on ${randomProduct.name}`,
            time: Date.now(),
          };
          setNotifications((prev) => [...prev, bidNotification]);
          
          // Remove notification after 4 seconds
          setTimeout(() => {
            setNotifications((prev) => prev.filter((n) => n.id !== bidNotification.id));
          }, 4000);
        }
      }, 15000); // Check for bids every 15 seconds

      return () => {
        clearTimeout(threeBidsTimeout);
      };

      // Simulate viewer count changes
      const viewerInterval = setInterval(() => {
        setViewerCount((prev) => {
          const change = Math.floor(Math.random() * 5) - 2; // -2 to +2
          return Math.max(0, prev + change);
        });
      }, 3000);
      
      // Generate dummy comments after 5 seconds delay, then every 2-5 seconds
      const commentDelayTimeout = setTimeout(() => {
        const generateComment = () => {
          if (Math.random() > 0.3) { // 70% chance to add a comment
            const randomUser = dummyUsers[Math.floor(Math.random() * dummyUsers.length)];
            let randomMessage = dummyComments[Math.floor(Math.random() * dummyComments.length)];
            
            // 30% chance to mention a product if products exist
            if (products.length > 0 && Math.random() > 0.7) {
              const randomProduct = products[Math.floor(Math.random() * products.length)];
              const productComments = [
                `How much is ${randomProduct.name}?`,
                `I want ${randomProduct.name}!`,
                `${randomProduct.name} looks amazing!`,
                `Can I bid on ${randomProduct.name}?`,
                `What's the price for ${randomProduct.name}?`,
                `I'm interested in ${randomProduct.name}!`,
              ];
              randomMessage = productComments[Math.floor(Math.random() * productComments.length)];
            }
            
            const newComment = {
              id: `comment-${Date.now()}-${Math.random()}`,
              user: randomUser.name,
              message: randomMessage,
              time: Date.now(),
              avatar: randomUser.avatar,
            };
            
            setComments((prev) => {
              const updated = [...prev, newComment];
              // Keep only last 50 comments
              return updated.slice(-50);
            });
          }
        };
        
        // Generate first comment immediately after delay
        generateComment();
        
        commentIntervalRef.current = setInterval(generateComment, Math.random() * 3000 + 2000); // Random interval between 2-5 seconds
      }, 5000); // Wait 5 seconds before starting comments
      
      return () => {
        clearInterval(viewerInterval);
        clearTimeout(commentDelayTimeout);
        if (commentIntervalRef.current) {
          clearInterval(commentIntervalRef.current);
          commentIntervalRef.current = null;
        }
      };
    } else {
      if (streamTimer.current) {
        clearInterval(streamTimer.current);
      }
      if (bidTimer.current) {
        clearInterval(bidTimer.current);
      }
      if (commentIntervalRef.current) {
        clearInterval(commentIntervalRef.current);
        commentIntervalRef.current = null;
      }
      setComments([]);
      setNotifications([]);
      setActiveBidPopUps([]);
    }

    return () => {
      if (streamTimer.current) {
        clearInterval(streamTimer.current);
      }
      if (bidTimer.current) {
        clearInterval(bidTimer.current);
      }
      if (commentIntervalRef.current) {
        clearInterval(commentIntervalRef.current);
        commentIntervalRef.current = null;
      }
    };
  }, [isLive, pulseAnim, products]);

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
          Alert.alert('Permissions Required', 'Camera and microphone permissions are required to go live');
          return false;
        }
      } catch (err) {
        console.warn(err);
        return false;
      }
    }
    return true;
  };

  const initializeCamera = async () => {
    const hasPermission = await requestPermissions();
    if (!hasPermission) return;

    try {
      // Get user media with camera and microphone
      const stream = await mediaDevices.getUserMedia({
        audio: !isMuted,
        video: {
          width: { min: 640, ideal: 1280 },
          height: { min: 480, ideal: 720 },
          frameRate: { min: 30, ideal: 30 },
          facingMode: cameraType === 'front' ? 'user' : 'environment',
        },
      });

      if (stream) {
        setLocalStream(stream);
        setStream(stream);
        console.log('Camera initialized successfully');
      } else {
        throw new Error('Failed to get media stream');
      }
    } catch (error: any) {
      console.error('Camera initialization error:', error);
      Alert.alert(
        'Camera Error', 
        error.message || 'Failed to initialize camera. Please check permissions and try again.'
      );
    }
  };

  const [currentStreamId, setCurrentStreamId] = useState<string | null>(null);

  const handleStartLive = async () => {
    if (!title.trim()) {
      Alert.alert('Title Required', 'Please enter a title for your live session');
      return;
    }

    try {
      // Build tags array from comma-separated input
      const cleanedTags =
        tagsInput
          .split(',')
          .map((t) => t.trim())
          .filter(Boolean) || [];

      if (isScheduled) {
        if (!scheduledAt.trim()) {
          Alert.alert('Schedule Required', 'Please enter when this live should start.');
          return;
        }

        Haptics.trigger('impactMedium');

        const liveStream = await streamService.scheduleLiveStream({
          title,
          scheduledAt,
          isRecordingEnabled: true,
          tags: cleanedTags,
        });

        setCurrentStreamId(
          (liveStream.id as string | undefined) ??
            (liveStream._id as string | undefined) ??
            null,
        );

        Alert.alert(
          'Live Scheduled',
          'Your livestream has been scheduled successfully.',
        );
        Haptics.trigger('notificationSuccess');
        return;
      }

      // Immediate start: initialize camera and start live right away
      Haptics.trigger('impactMedium');
      await initializeCamera();

      const liveStream = await streamService.scheduleLiveStream({
        title,
        scheduledAt: new Date().toISOString(),
        isRecordingEnabled: true,
        tags: cleanedTags,
      });

      setCurrentStreamId(
        (liveStream.id as string | undefined) ??
          (liveStream._id as string | undefined) ??
          null,
      );
      setIsLive(true);
      Haptics.trigger('notificationSuccess');
    } catch (error: any) {
      Alert.alert('Error', error.message || 'Failed to start live stream');
      Haptics.trigger('notificationError');
    }
  };

  const cleanupStream = () => {
    // Stop all tracks in local stream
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
      setPeerConnection(null);
    }

    // Clear stream state
    setStream(null);
  };

  const handleEndLive = async () => {
    Alert.alert(
      'End Live Stream',
      'Are you sure you want to end this live session?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'End Stream',
          style: 'destructive',
          onPress: async () => {
            try {
              // End stream on server if we have a stream ID
              if (currentStreamId) {
                await streamService.endLiveStream(currentStreamId);
              }
              
              // Clean up WebRTC resources
              cleanupStream();
              
              setIsLive(false);
              setStreamDuration(0);
              setHasPermissions(false);
              setCurrentStreamId(null);
              Haptics.trigger('notificationSuccess');
              
              navigation.goBack();
            } catch (error: any) {
              console.error('Error ending stream:', error);
              // Still clean up local resources even if API call fails
              cleanupStream();
              setIsLive(false);
              setStreamDuration(0);
              setHasPermissions(false);
              setCurrentStreamId(null);
              navigation.goBack();
            }
          },
        },
      ]
    );
  };

  // Add comment to livestream
  const handleAddComment = async (message: string) => {
    if (!currentStreamId || !message.trim()) return;
    
    try {
      await streamService.addComment(currentStreamId, message);
    } catch (error: any) {
      console.error('Error adding comment:', error);
      // Don't show error to user, just log it
    }
  };

  // Bid on product
  const handleBidProduct = async (productId: string, amount: number) => {
    if (!currentStreamId) return;
    
    try {
      await streamService.bidProduct(currentStreamId, productId, amount);
    } catch (error: any) {
      console.error('Error bidding on product:', error);
      Alert.alert('Error', error.message || 'Failed to place bid');
    }
  };

  // Mark product as sold
  const handleMarkProductAsSold = async (productId: string, amount: number) => {
    if (!currentStreamId) return;
    
    try {
      await streamService.markProductAsSold(currentStreamId, productId, amount);
    } catch (error: any) {
      console.error('Error marking product as sold:', error);
      Alert.alert('Error', error.message || 'Failed to mark product as sold');
    }
  };

  // Add product to livestream
  const handleAddProductToStream = async (productData: {
    existingProductId?: string;
    name?: string;
    description?: string;
    price?: number;
    category?: string;
    images?: string[];
  }) => {
    if (!currentStreamId) return;
    
    try {
      await streamService.addProductToLivestream(currentStreamId, productData);
      Haptics.trigger('notificationSuccess');
    } catch (error: any) {
      console.error('Error adding product to stream:', error);
      Alert.alert('Error', error.message || 'Failed to add product to stream');
    }
  };

  const toggleCamera = async () => {
    Haptics.trigger('impactLight');
    const newCameraType = cameraType === 'front' ? 'back' : 'front';
    setCameraType(newCameraType);
    
    // Reinitialize camera with new facing mode if stream is active
    if (isLive && localStream) {
      try {
        // Stop old video tracks only
        const videoTracks = localStream.getVideoTracks();
        videoTracks.forEach((track: any) => {
          track.stop();
          track.release();
        });

        // Remove old video tracks from stream
        videoTracks.forEach((track: any) => {
          localStream.removeTrack(track);
        });
        
        // Get new video stream with different camera
        const newVideoStream = await mediaDevices.getUserMedia({
          video: {
            width: { min: 640, ideal: 1280 },
            height: { min: 480, ideal: 720 },
            frameRate: { min: 30, ideal: 30 },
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

          // Release the temporary stream (we only needed its tracks)
          newVideoStream.getTracks().forEach((track: any) => {
            if (track.kind === 'audio') {
              track.stop();
            }
          });

          setLocalStream(localStream);
          setStream(localStream);
        }
      } catch (error: any) {
        console.error('Error switching camera:', error);
        Alert.alert('Camera Error', 'Failed to switch camera. Please try again.');
      }
    }
  };

  const toggleMute = () => {
    Haptics.trigger('impactLight');
    const newMutedState = !isMuted;
    setIsMuted(newMutedState);
    
    // Update audio track if stream exists
    if (localStream) {
      const audioTracks = localStream.getAudioTracks();
      audioTracks.forEach((track: any) => {
        track.enabled = !newMutedState; // When muted, track should be disabled
      });
    }
  };

  const toggleVideo = () => {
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

  const handleAddProduct = () => {
    Haptics.trigger('impactMedium');
    setNewProduct({ name: '', price: '', description: '', category: '', image: null });
    setShowProductModal(true);
  };

  const handleSelectProductImage = () => {
    launchImageLibrary(
      {
        mediaType: 'photo',
        quality: 0.8,
      },
      (response) => {
        if (response.assets && response.assets[0]) {
          setNewProduct({ ...newProduct, image: response.assets[0].uri || null });
        }
      }
    );
  };

  const handleSaveProduct = async () => {
    if (!newProduct.name.trim() || !newProduct.price.trim()) {
      Alert.alert('Required Fields', 'Please fill in product name and price');
      return;
    }

    const product: Product = {
      id: `product-${Date.now()}`,
      name: newProduct.name,
      price: parseFloat(newProduct.price),
      description: newProduct.description,
      // Use the same image we send to backend
      image: newProduct.image || undefined,
      isAuction: false,
      bids: [],
    };

    // If live, add product to stream via API
    if (isLive && currentStreamId) {
      try {
        await handleAddProductToStream({
          name: newProduct.name,
          description: newProduct.description,
          price: parseFloat(newProduct.price),
          category: newProduct.category || 'general',
          images: newProduct.image ? [newProduct.image] : undefined,
        });
      } catch (error) {
        console.error('Failed to add product to stream:', error);
        // Continue to add locally even if API call fails
      }
    }

    setProducts([...products, product]);
    setShowProductModal(false);
    Haptics.trigger('notificationSuccess');
    
    // If live, trigger some comments and potentially start an auction for the new product
    if (isLive) {
      // Generate 2-3 comments about the new product after 2 seconds
      setTimeout(() => {
        const commentCount = Math.floor(Math.random() * 2) + 2; // 2-3 comments
        for (let i = 0; i < commentCount; i++) {
          setTimeout(() => {
            const randomUser = dummyUsers[Math.floor(Math.random() * dummyUsers.length)];
            const productComments = [
              `How much is ${product.name}?`,
              `I want ${product.name}!`,
              `${product.name} looks amazing!`,
              `Can I bid on ${product.name}?`,
              `What's the price for ${product.name}?`,
              `I'm interested in ${product.name}!`,
              `This ${product.name} is perfect!`,
            ];
            const randomMessage = productComments[Math.floor(Math.random() * productComments.length)];
            
            const newComment = {
              id: `comment-${Date.now()}-${i}-${Math.random()}`,
              user: randomUser.name,
              message: randomMessage,
              time: Date.now(),
              avatar: randomUser.avatar,
            };
            
            setComments((prev) => {
              const updated = [...prev, newComment];
              return updated.slice(-50);
            });
          }, i * 1500); // Stagger comments by 1.5 seconds
        }
      }, 2000);
      
      // 50% chance to automatically start an auction for the new product after 5 seconds
      if (Math.random() > 0.5) {
        setTimeout(() => {
          setProducts((prev) =>
            prev.map((p) => {
              if (p.id === product.id) {
                return {
                  ...p,
                  isAuction: true,
                  startingBid: p.price,
                  currentBid: p.price,
                  bids: [],
                };
              }
              return p;
            })
          );
          
          // Trigger first bid after auction starts (3 seconds later)
          setTimeout(() => {
            const bidderNames = ['Sarah M.', 'John D.', 'Emma L.', 'Mike T.', 'Lisa K.', 'David R.', 'Anna B.', 'Chris P.'];
            const bidderName = bidderNames[Math.floor(Math.random() * bidderNames.length)];
            const newBid = product.price + (Math.random() * 10 + 5);
            
            const newBidObj: Bid = {
              id: `bid-${Date.now()}`,
              bidderName,
              amount: newBid,
              timestamp: Date.now(),
            };
            
            setProducts((prev) =>
              prev.map((p) => {
                if (p.id === product.id) {
                  return {
                    ...p,
                    currentBid: newBid,
                    highestBidder: bidderName,
                    bids: [newBidObj],
                  };
                }
                return p;
              })
            );
            
            // Show bidder pop-up
            const bidPopUp = {
              id: `bid-popup-${Date.now()}`,
              bidderName,
              amount: newBid,
              productName: product.name,
              timestamp: Date.now(),
            };
            setActiveBidPopUps((prev) => [...prev, bidPopUp]);
            Haptics.trigger('impactMedium');
            
            setTimeout(() => {
              setActiveBidPopUps((prev) => prev.filter((p) => p.id !== bidPopUp.id));
            }, 4000);
          }, 3000);
        }, 5000);
      }
    }
  };

  const handleStartAuction = (product: Product) => {
    Haptics.trigger('impactMedium');
    // Simply convert product to auction - creator doesn't place bids
    setProducts(
      products.map((p) => {
        if (p.id === product.id) {
          return {
            ...p,
            isAuction: true,
            startingBid: p.price,
            currentBid: p.price,
            bids: p.bids || [],
          };
        }
        return p;
      })
    );
    Haptics.trigger('notificationSuccess');
    Alert.alert('Auction Started', `${product.name} is now open for bidding!`);
  };

  const handleViewAuction = (product: Product) => {
    Haptics.trigger('impactLight');
    setSelectedAuctionProduct(product);
    setShowAuctionDetails(true);
  };

  const handleSellToHighestBidder = () => {
    if (!selectedAuctionProduct || !selectedAuctionProduct.bids || selectedAuctionProduct.bids.length === 0) {
      Alert.alert('No Bids', 'There are no bids on this product yet.');
      return;
    }

    const highestBid = selectedAuctionProduct.bids[0]; // Already sorted by highest first
    Haptics.trigger('impactMedium');
    
    Alert.alert(
      'Confirm Sale',
      `Sell ${selectedAuctionProduct.name} to ${highestBid.bidderName} for $${highestBid.amount.toFixed(2)}?`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Confirm Sale',
          style: 'default',
          onPress: () => {
            // In production, process payment here
            Alert.alert(
              'Sale Confirmed',
              `Product sold to ${highestBid.bidderName} for $${highestBid.amount.toFixed(2)}. Payment processing...`,
              [{ text: 'OK', onPress: () => setShowAuctionDetails(false) }]
            );
            Haptics.trigger('notificationSuccess');
          },
        },
      ]
    );
  };

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

  // Animated Comment Component - TikTok Style
  const AnimatedComment: React.FC<{ comment: { id: string; user: string; message: string; time: number; avatar?: string } }> = ({ comment }) => {
    const slideAnim = useRef(new Animated.Value(-100)).current;
    const opacityAnim = useRef(new Animated.Value(0)).current;
    const scaleAnim = useRef(new Animated.Value(0.8)).current;

    useEffect(() => {
      // Animate in from left with fade and scale (TikTok-style)
      Animated.parallel([
        Animated.spring(slideAnim, {
          toValue: 0,
          tension: 50,
          friction: 7,
          useNativeDriver: true,
        }),
        Animated.timing(opacityAnim, {
          toValue: 1,
          duration: 350,
          useNativeDriver: true,
        }),
        Animated.spring(scaleAnim, {
          toValue: 1,
          tension: 60,
          friction: 7,
          useNativeDriver: true,
        }),
      ]).start();
    }, []);

    return (
      <Animated.View
        style={[
          styles.commentItem,
          {
            opacity: opacityAnim,
            transform: [
              { translateX: slideAnim },
              { scale: scaleAnim },
            ],
          },
        ]}
      >
        <Animated.View 
          style={[
            styles.commentAvatar,
            {
              transform: [{ scale: scaleAnim }],
            },
          ]}
        >
          <Text style={styles.commentAvatarEmoji}>{comment.avatar || '👤'}</Text>
        </Animated.View>
        <View style={styles.commentContent}>
          <Text style={styles.commentUser}>{comment.user}</Text>
          <Text style={styles.commentMessage}>{comment.message}</Text>
        </View>
      </Animated.View>
    );
  };

  // Bidder Pop-up Component - TikTok Gift Style
  const BidderPopUp: React.FC<{ bidderName: string; amount: number; productName: string; index: number }> = ({ bidderName, amount, productName, index }) => {
    const slideYAnim = useRef(new Animated.Value(height)).current;
    const opacityAnim = useRef(new Animated.Value(0)).current;
    const scaleAnim = useRef(new Animated.Value(0.8)).current;

    useEffect(() => {
      // Animate in from bottom (TikTok gift style)
      Animated.parallel([
        Animated.spring(slideYAnim, {
          toValue: -(index * 80 + 100), // Stack multiple bids
          tension: 50,
          friction: 8,
          useNativeDriver: true,
        }),
        Animated.timing(opacityAnim, {
          toValue: 1,
          duration: 400,
          useNativeDriver: true,
        }),
        Animated.spring(scaleAnim, {
          toValue: 1,
          tension: 50,
          friction: 8,
          useNativeDriver: true,
        }),
      ]).start();

      // Animate out after 3 seconds
      const timeout = setTimeout(() => {
        Animated.parallel([
          Animated.timing(slideYAnim, {
            toValue: -(index * 80 + 200),
            duration: 500,
            useNativeDriver: true,
          }),
          Animated.timing(opacityAnim, {
            toValue: 0,
            duration: 500,
            useNativeDriver: true,
          }),
          Animated.timing(scaleAnim, {
            toValue: 0.6,
            duration: 500,
            useNativeDriver: true,
          }),
        ]).start();
      }, 3000);

      return () => clearTimeout(timeout);
    }, [index]);

    return (
      <Animated.View
        style={[
          styles.bidderPopUpContainer,
          {
            opacity: opacityAnim,
            transform: [
              { translateY: slideYAnim },
              { scale: scaleAnim },
            ],
          },
        ]}
        pointerEvents="box-none"
      >
        <View style={styles.bidderPopUpContent}>
          <View style={styles.bidderPopUpLeft}>
            <View style={styles.bidderAvatarContainer}>
              <Icon name="person" size={24} color={colors.neutral.white} />
            </View>
            <View style={styles.bidderInfo}>
              <Text style={styles.bidderPopUpName} numberOfLines={1}>{bidderName}</Text>
              <Text style={styles.bidderPopUpProduct} numberOfLines={1}>{productName}</Text>
            </View>
          </View>
          <View style={styles.bidderPopUpRight}>
            <View style={styles.bidderAmountContainer}>
              <Icon name="gavel" size={16} color={colors.accent.teal} />
              <Text style={styles.bidderPopUpAmount}>${amount.toFixed(2)}</Text>
            </View>
          </View>
        </View>
      </Animated.View>
    );
  };

  // Notification Pop-up Component
  const NotificationPopUp: React.FC<{ notification: { id: string; type: 'bid' | 'comment'; message: string; time: number } }> = ({ notification }) => {
    const slideAnim = useRef(new Animated.Value(-100)).current;
    const opacityAnim = useRef(new Animated.Value(0)).current;

    useEffect(() => {
      // Slide in and fade in
      Animated.parallel([
        Animated.spring(slideAnim, {
          toValue: 0,
          tension: 50,
          friction: 7,
          useNativeDriver: true,
        }),
        Animated.timing(opacityAnim, {
          toValue: 1,
          duration: 300,
          useNativeDriver: true,
        }),
      ]).start();

      // Slide out and fade out before removal
      const timeout = setTimeout(() => {
        Animated.parallel([
          Animated.timing(slideAnim, {
            toValue: -100,
            duration: 300,
            useNativeDriver: true,
          }),
          Animated.timing(opacityAnim, {
            toValue: 0,
            duration: 300,
            useNativeDriver: true,
          }),
        ]).start();
      }, notification.type === 'bid' ? 3500 : 2500);

      return () => clearTimeout(timeout);
    }, []);

    return (
      <Animated.View
        style={[
          styles.notificationPopUp,
          {
            opacity: opacityAnim,
            transform: [{ translateX: slideAnim }],
          },
        ]}
      >
        <View
          style={[
            styles.notificationPopUpContent,
            notification.type === 'bid' && styles.notificationPopUpBid,
          ]}
        >
          <Icon
            name={notification.type === 'bid' ? 'gavel' : 'chatbubble'}
            size={20}
            color={colors.neutral.white}
            style={styles.notificationIcon}
          />
          <Text style={styles.notificationPopUpText} numberOfLines={2}>
            {notification.message}
          </Text>
        </View>
      </Animated.View>
    );
  };

  const requestCameraAndMicAccess = async () => {
    setIsRequestingPermissions(true);
    Haptics.trigger('impactMedium');
    
    // Request permissions
    let hasPermission = true;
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
          Alert.alert(
            'Permissions Required', 
            'Camera and microphone permissions are required to go live. Please enable them in your device settings.',
            [
              { text: 'Cancel', style: 'cancel' },
              { text: 'Open Settings', onPress: () => {
                // On Android, you can open settings with Linking.openSettings()
                if (Platform.OS === 'android') {
                  Linking.openSettings();
                }
              }}
            ]
          );
          hasPermission = false;
          setHasPermissions(false);
          setIsRequestingPermissions(false);
          return;
        }
      } catch (err) {
        console.warn(err);
        hasPermission = false;
        setHasPermissions(false);
        setIsRequestingPermissions(false);
        return;
      }
    }
    
    if (!hasPermission) {
      setIsRequestingPermissions(false);
      return;
    }

    setHasPermissions(true);

    try {
      // Configure WebRTC constraints for optimal live streaming
      const constraints: any = {
        audio: true, // Simplified audio constraints for react-native-webrtc
        video: {
          width: { min: 640, ideal: 1280, max: 1920 },
          height: { min: 480, ideal: 720, max: 1080 },
          frameRate: { min: 24, ideal: 30, max: 60 },
          facingMode: cameraType === 'front' ? 'user' : 'environment',
          aspectRatio: 16 / 9,
        },
      };

      // Get user media with camera and microphone
      const stream = await mediaDevices.getUserMedia(constraints);

      if (stream) {
        // Configure stream tracks for live streaming
        const videoTracks = stream.getVideoTracks();
        const audioTracks = stream.getAudioTracks();

        // Set video track settings
        videoTracks.forEach((track: any) => {
          track.contentHint = 'motion'; // Optimize for video content
          // Apply constraints
          const settings = track.getSettings();
          console.log('Video track settings:', settings);
        });

        // Set audio track settings
        audioTracks.forEach((track: any) => {
          track.contentHint = 'speech'; // Optimize for speech
          const settings = track.getSettings();
          console.log('Audio track settings:', settings);
        });

        // Create RTCPeerConnection for WebRTC streaming
        const configuration = {
          iceServers: [
            { urls: 'stun:stun.l.google.com:19302' },
            { urls: 'stun:stun1.l.google.com:19302' },
          ],
        };

        const pc = new RTCPeerConnection(configuration);
        peerConnectionRef.current = pc;
        setPeerConnection(pc);

        // Add tracks to peer connection
        stream.getTracks().forEach((track: any) => {
          pc.addTrack(track, stream);
        });

        // Handle ICE candidates (for peer connection)
        // Note: react-native-webrtc uses property-based event handlers
        (pc as any).onicecandidate = (event: any) => {
          if (event && event.candidate) {
            console.log('ICE candidate:', event.candidate);
            // In production, send ICE candidate to signaling server
          }
        };

        // Handle connection state changes
        (pc as any).onconnectionstatechange = () => {
          const state = (pc as any).connectionState;
          console.log('Peer connection state:', state);
          if (state === 'failed' || state === 'disconnected') {
            console.warn('Peer connection lost');
          }
        };

        setLocalStream(stream);
        setStream(stream);
        console.log('Camera and WebRTC initialized successfully');
        
        // Start live stream - handle API call gracefully
        try {
          const liveStream = await streamService.createLiveStream({
            title: title || 'Live Session',
            description: description || '',
            products: products.map((p) => p.id),
            tags: [],
          });
          console.log('Live stream started on server:', liveStream);
          setCurrentStreamId((liveStream.id as string | undefined) ?? (liveStream._id as string | undefined) ?? null);
          setIsLive(true);
          Haptics.trigger('notificationSuccess');
        } catch (error: any) {
          // If API call fails, still allow local streaming
          console.warn('Failed to start live stream on server (continuing with local stream):', error);
          // Don't show error alert - just log it and continue
          // The stream is already initialized locally, so we can proceed
          setIsLive(true);
          Haptics.trigger('notificationSuccess');
          console.log('Local live stream started (server connection failed)');
        }
      } else {
        throw new Error('Failed to get media stream');
      }
    } catch (error: any) {
      console.error('Camera initialization error:', error);
      setHasPermissions(false);
      cleanupStream();
      Alert.alert(
        'Camera Error', 
        error.message || 'Failed to initialize camera. Please check permissions and try again.',
        [
          { text: 'OK', style: 'cancel' },
          { text: 'Retry', onPress: requestCameraAndMicAccess }
        ]
      );
    } finally {
      setIsRequestingPermissions(false);
    }
  };

  // Permissions are requested only when user taps "Start Live Stream" (form first, then live)

  if (isLive) {
    return (
      <View style={styles.container}>
        {/* Camera Preview - Full Screen */}
        <View style={styles.cameraContainer}>
          {isVideoEnabled && localStream ? (
            <RTCView
              streamURL={localStream.toURL()}
              style={styles.cameraPreview}
              objectFit="cover"
              mirror={cameraType === 'front'}
            />
          ) : (
            <View style={styles.cameraDisabled}>
              <Icon name="videocam-off" size={64} color={colors.neutral.white} />
              <Text style={styles.cameraDisabledText}>
                {localStream ? 'Camera Disabled' : 'Initializing Camera...'}
              </Text>
            </View>
          )}
        </View>

        <SafeAreaView style={styles.safeArea} edges={['top', 'bottom']} pointerEvents="box-none">
          {/* Top Bar - Live Indicator & Duration */}
          <View style={styles.topBar}>
            <View style={styles.liveIndicator}>
              <Animated.View
                style={[
                  styles.liveDot,
                  {
                    transform: [{ scale: pulseAnim }],
                  },
                ]}
              />
              <Text style={styles.liveText}>LIVE</Text>
              <Text style={styles.viewerCount}>{viewerCount}</Text>
            </View>
            <View style={styles.durationContainer}>
              <Icon name="time-outline" size={16} color={colors.neutral.white} />
              <Text style={styles.duration}>{formatTime(streamDuration)}</Text>
            </View>
          </View>

          {/* Right Side Controls - Vertical Stack */}
          <View style={styles.rightControls}>
            <TouchableOpacity 
              style={styles.rightControlButton} 
              onPress={toggleCamera} 
              activeOpacity={0.7}
            >
              <View style={styles.controlButtonInner}>
                <Icon name="camera-reverse" size={24} color={colors.neutral.white} />
              </View>
            </TouchableOpacity>
            
            <TouchableOpacity
              style={styles.rightControlButton}
              onPress={toggleMute}
              activeOpacity={0.7}
            >
              <View style={[
                styles.controlButtonInner,
                isMuted && styles.controlButtonActive
              ]}>
                <Icon
                  name={isMuted ? 'mic-off' : 'mic'}
                  size={24}
                  color={colors.neutral.white}
                />
              </View>
            </TouchableOpacity>
            
            <TouchableOpacity
              style={styles.rightControlButton}
              onPress={toggleVideo}
              activeOpacity={0.7}
            >
              <View style={[
                styles.controlButtonInner,
                !isVideoEnabled && styles.controlButtonActive
              ]}>
                <Icon
                  name={isVideoEnabled ? 'videocam' : 'videocam-off'}
                  size={24}
                  color={colors.neutral.white}
                />
              </View>
            </TouchableOpacity>
            
            <TouchableOpacity
              style={styles.endLiveButton}
              onPress={handleEndLive}
              activeOpacity={0.8}
            >
              <View style={styles.endLiveButtonInner}>
                <Icon name="stop" size={20} color={colors.neutral.white} />
              </View>
            </TouchableOpacity>
          </View>

          {/* Bottom Products Bar */}
          <View style={styles.bottomBar}>
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.productsScroll}
            >
              {products.map((product) => (
                <TouchableOpacity
                  key={product.id}
                  style={styles.productCard}
                  onPress={() => handleViewAuction(product)}
                  activeOpacity={0.8}
                >
                  {product.image ? (
                    <Image source={{ uri: product.image }} style={styles.productImage} />
                  ) : (
                    <View style={styles.productImagePlaceholder}>
                      <Icon name="cube-outline" size={20} color={colors.neutral[400]} />
                    </View>
                  )}
                  <View style={styles.productInfo}>
                    <Text style={styles.productName} numberOfLines={1}>
                      {product.name}
                    </Text>
                    <Text style={styles.productPrice}>
                      {`$${product.isAuction && product.currentBid ? product.currentBid.toFixed(2) : product.price.toFixed(2)}`}
                    </Text>
                    {product.isAuction && product.bids && product.bids.length > 0 && (
                      <View style={styles.bidInfoRow}>
                        <Icon name="people" size={10} color={colors.accent.teal} />
                        <Text style={styles.bidCount}>{product.bids.length} bid{product.bids.length !== 1 ? 's' : ''}</Text>
                      </View>
                    )}
                    {product.isAuction && product.highestBidder && (
                      <Text style={styles.highestBidderText} numberOfLines={1}>
                        {product.highestBidder}
                      </Text>
                    )}
                  </View>
                  {product.isAuction ? (
                    <View style={styles.auctionBadge}>
                      <Icon name="gavel" size={10} color={colors.neutral.white} />
                    </View>
                  ) : (
                    <TouchableOpacity
                      style={styles.startAuctionBadge}
                      onPress={() => handleStartAuction(product)}
                      activeOpacity={0.7}
                    >
                      <Icon name="gavel-outline" size={10} color={colors.accent.teal} />
                    </TouchableOpacity>
                  )}
                </TouchableOpacity>
              ))}
              <TouchableOpacity
                style={styles.addProductButton}
                onPress={handleAddProduct}
                activeOpacity={0.8}
              >
                <View style={styles.addProductButtonInner}>
                  <Icon name="add" size={24} color={colors.neutral.white} />
                </View>
                <Text style={styles.addProductText}>Add</Text>
              </TouchableOpacity>
            </ScrollView>
          </View>

          {/* Pop-up Notifications - Only show bid notifications, not comments */}
          <View style={styles.notificationsContainer} pointerEvents="box-none">
            {notifications
              .filter((notification) => notification.type === 'bid')
              .map((notification) => (
                <NotificationPopUp key={notification.id} notification={notification} />
              ))}
          </View>

          {/* Bidder Pop-ups - TikTok Gift Style */}
          <View style={styles.bidderPopUpsContainer} pointerEvents="box-none">
            {activeBidPopUps.map((bidPopUp, index) => (
              <BidderPopUp
                key={bidPopUp.id}
                bidderName={bidPopUp.bidderName}
                amount={bidPopUp.amount}
                productName={bidPopUp.productName}
                index={index}
              />
            ))}
          </View>

          {/* Comments Overlay - TikTok Style */}
          <View style={styles.commentsOverlay} pointerEvents="box-none">
            <ScrollView
              style={styles.commentsScrollView}
              contentContainerStyle={styles.commentsScrollContent}
              showsVerticalScrollIndicator={false}
              ref={(ref) => {
                if (ref && comments.length > 0) {
                  setTimeout(() => {
                    ref.scrollToEnd({ animated: true });
                  }, 100);
                }
              }}
            >
              {comments.map((comment) => (
                <AnimatedComment key={comment.id} comment={comment} />
              ))}
            </ScrollView>
          </View>
        </SafeAreaView>

        {/* Product Modal - Accessible during live */}
        <Modal
          visible={showProductModal}
          transparent
          animationType="slide"
          onRequestClose={() => setShowProductModal(false)}
        >
          <View style={styles.modalOverlay}>
            <View style={styles.modalContent}>
              <View style={styles.modalHeader}>
                <Text style={styles.modalTitle}>Add Product</Text>
                <TouchableOpacity
                  onPress={() => setShowProductModal(false)}
                  style={styles.modalClose}
                >
                  <Icon name="close" size={24} color={colors.neutral.black} />
                </TouchableOpacity>
              </View>

              <ScrollView showsVerticalScrollIndicator={false}>
                <View style={styles.modalInputSection}>
                  <Text style={styles.modalInputLabel}>Product Name *</Text>
                  <TextInput
                    style={styles.modalInput}
                    value={newProduct.name}
                    onChangeText={(text) => setNewProduct({ ...newProduct, name: text })}
                    placeholder="Enter product name"
                  />
                </View>

                <View style={styles.modalInputSection}>
                  <Text style={styles.modalInputLabel}>Price *</Text>
                  <TextInput
                    style={styles.modalInput}
                    value={newProduct.price}
                    onChangeText={(text) => setNewProduct({ ...newProduct, price: text })}
                    keyboardType="decimal-pad"
                    placeholder="0.00"
                  />
                </View>

                <View style={styles.modalInputSection}>
                  <Text style={styles.modalInputLabel}>Description</Text>
                  <TextInput
                    style={[styles.modalInput, styles.modalTextArea]}
                    value={newProduct.description}
                    onChangeText={(text) => setNewProduct({ ...newProduct, description: text })}
                    placeholder="Product description"
                    multiline
                    numberOfLines={3}
                  />
                </View>

                <View style={styles.modalInputSection}>
                  <Text style={styles.modalInputLabel}>Product Image</Text>
                  <TouchableOpacity
                    style={styles.imagePickerButton}
                    onPress={handleSelectProductImage}
                    activeOpacity={0.8}
                  >
                    {newProduct.image ? (
                      <Image source={{ uri: newProduct.image }} style={styles.selectedImage} />
                    ) : (
                      <View style={styles.imagePickerPlaceholder}>
                        <Icon name="image-outline" size={32} color={colors.neutral[400]} />
                        <Text style={styles.imagePickerText}>Select Image</Text>
                      </View>
                    )}
                  </TouchableOpacity>
                </View>

                <TouchableOpacity
                  style={styles.saveButton}
                  onPress={handleSaveProduct}
                  activeOpacity={0.8}
                >
                  <View style={styles.saveButtonInner}>
                    <Text style={styles.saveButtonText}>Save Product</Text>
                  </View>
                </TouchableOpacity>
              </ScrollView>
            </View>
          </View>
        </Modal>

        {/* Auction Details Modal */}
        <Modal
          visible={showAuctionDetails}
          transparent
          animationType="slide"
          onRequestClose={() => setShowAuctionDetails(false)}
        >
          <View style={styles.modalOverlay}>
            <View style={styles.modalContent}>
              <View style={styles.modalHeader}>
                <Text style={styles.modalTitle}>Auction Details</Text>
                <TouchableOpacity
                  onPress={() => setShowAuctionDetails(false)}
                  style={styles.modalClose}
                >
                  <Icon name="close" size={24} color={colors.neutral.black} />
                </TouchableOpacity>
              </View>

              {selectedAuctionProduct && (
                <>
                  <View style={styles.auctionProductInfo}>
                    {selectedAuctionProduct.image ? (
                      <Image
                        source={{ uri: selectedAuctionProduct.image }}
                        style={styles.auctionProductImage}
                      />
                    ) : (
                      <View style={styles.auctionProductImagePlaceholder}>
                        <Icon name="cube-outline" size={32} color={colors.neutral[400]} />
                      </View>
                    )}
                    <Text style={styles.auctionProductName}>{selectedAuctionProduct.name}</Text>
                    <View style={styles.currentBidContainer}>
                      <Text style={styles.currentBidLabel}>Current Bid</Text>
                      <Text style={styles.currentBidAmount}>
                        ${(selectedAuctionProduct.currentBid || selectedAuctionProduct.price).toFixed(2)}
                      </Text>
                      {selectedAuctionProduct.highestBidder && (
                        <Text style={styles.highestBidder}>
                          Leading: {selectedAuctionProduct.highestBidder}
                        </Text>
                      )}
                    </View>
                  </View>

                  <View style={styles.bidsSection}>
                    <Text style={styles.bidsSectionTitle}>
                      All Bidders ({selectedAuctionProduct.bids?.length || 0})
                    </Text>
                    <ScrollView style={styles.bidsList} showsVerticalScrollIndicator={false}>
                      {selectedAuctionProduct.bids && selectedAuctionProduct.bids.length > 0 ? (
                        <>
                          {selectedAuctionProduct.bids.map((bid, index) => (
                            <View 
                              key={bid.id} 
                              style={[
                                styles.bidItem,
                                index === 0 && styles.bidItemHighest
                              ]}
                            >
                              <View style={styles.bidItemLeft}>
                                <View style={[
                                  styles.bidRankBadge,
                                  index === 0 && styles.bidRankBadgeFirst
                                ]}>
                                  <Text style={styles.bidRankText}>#{index + 1}</Text>
                                </View>
                                <View style={styles.bidItemInfo}>
                                  <View style={styles.bidderNameRow}>
                                    <Text style={[
                                      styles.bidderName,
                                      index === 0 && styles.bidderNameHighest
                                    ]}>
                                      {bid.bidderName}
                                    </Text>
                                    {index === 0 && (
                                      <View style={styles.winnerBadge}>
                                        <Icon name="trophy" size={12} color={colors.neutral.white} />
                                        <Text style={styles.winnerBadgeText}>WINNER</Text>
                                      </View>
                                    )}
                                  </View>
                                  <Text style={styles.bidTime}>
                                    {new Date(bid.timestamp).toLocaleTimeString()}
                                  </Text>
                                </View>
                              </View>
                              <View style={styles.bidAmountContainer}>
                                <Text style={[
                                  styles.bidAmount,
                                  index === 0 && styles.bidAmountFirst
                                ]}>
                                  ${bid.amount.toFixed(2)}
                                </Text>
                              </View>
                            </View>
                          ))}
                          
                          {/* Sell to Highest Bidder Button */}
                          <TouchableOpacity
                            style={styles.sellButton}
                            onPress={handleSellToHighestBidder}
                            activeOpacity={0.8}
                          >
                            <View style={styles.sellButtonInner}>
                              <Icon name="checkmark-circle" size={20} color={colors.neutral.white} />
                              <Text style={styles.sellButtonText}>
                                Sell to {selectedAuctionProduct.bids[0]?.bidderName || 'Highest Bidder'}
                              </Text>
                            </View>
                          </TouchableOpacity>
                        </>
                      ) : (
                        <View style={styles.noBidsContainer}>
                          <Icon name="gavel-outline" size={48} color={colors.neutral[400]} />
                          <Text style={styles.noBidsText}>No bids yet</Text>
                          <Text style={styles.noBidsSubtext}>Waiting for bidders...</Text>
                          {!selectedAuctionProduct.isAuction && (
                            <TouchableOpacity
                              style={styles.startAuctionButton}
                              onPress={() => {
                                handleStartAuction(selectedAuctionProduct);
                                setShowAuctionDetails(false);
                              }}
                              activeOpacity={0.8}
                            >
                              <View style={styles.startAuctionButtonInner}>
                                <Icon name="gavel" size={18} color={colors.neutral.white} />
                                <Text style={styles.startAuctionButtonText}>Start Auction</Text>
                              </View>
                            </TouchableOpacity>
                          )}
                        </View>
                      )}
                    </ScrollView>
                  </View>
                </>
              )}
            </View>
          </View>
        </Modal>

      </View>
    );
  }

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      keyboardVerticalOffset={Platform.OS === 'ios' ? 0 : 0}
    >
    <LinearGradient
      colors={colors.gradients.glossyBlack}
      style={styles.container}
    >
      <SafeAreaView style={styles.safeArea} edges={['top']}>
        <ScrollView
          style={styles.scrollView}
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
            keyboardShouldPersistTaps="handled"
        >
          {/* Header */}
          <View style={styles.header}>
            <TouchableOpacity
              style={styles.backButton}
              onPress={() => navigation.goBack()}
              activeOpacity={0.7}
            >
              <Icon name="chevron-back" size={24} color={colors.neutral.white} />
            </TouchableOpacity>
            <Text style={styles.headerTitle}>Create Live Session</Text>
            <View style={{ width: 40 }} />
          </View>

          {/* Title Input */}
          <View style={styles.inputSection}>
            <Text style={styles.inputLabel}>Session Title *</Text>
            <TextInput
              style={styles.input}
              value={title}
              onChangeText={setTitle}
              placeholder="Enter session title"
              placeholderTextColor={colors.neutral[400]}
            />
          </View>

          {/* Description Input */}
          <View style={styles.inputSection}>
            <Text style={styles.inputLabel}>Description</Text>
            <TextInput
              style={[styles.input, styles.textArea]}
              value={description}
              onChangeText={setDescription}
              placeholder="Describe your live session"
              placeholderTextColor={colors.neutral[400]}
              multiline
              numberOfLines={4}
            />
          </View>

          {/* Tags */}
          <View style={styles.inputSection}>
            <Text style={styles.inputLabel}>Tags (optional)</Text>
            <TextInput
              style={styles.input}
              value={tagsInput}
              onChangeText={setTagsInput}
              placeholder="wealth, money, greatness, influence"
              placeholderTextColor={colors.neutral[400]}
            />
          </View>

          {/* Schedule vs Start Now */}
          <View style={styles.inputSection}>
            <Text style={styles.inputLabel}>When to go live</Text>
            <View style={styles.scheduleRow}>
              <TouchableOpacity
                activeOpacity={0.8}
                onPress={() => setIsScheduled(false)}
                style={[
                  styles.scheduleOption,
                  !isScheduled && styles.scheduleOptionActive,
                ]}
              >
                <Icon
                  name="radio"
                  size={20}
                  color={!isScheduled ? colors.neutral.white : colors.neutral[400]}
                />
                <Text
                  style={[
                    styles.scheduleOptionText,
                    !isScheduled && styles.scheduleOptionTextActive,
                  ]}
                >
                  Start now
                </Text>
              </TouchableOpacity>
              <TouchableOpacity
                activeOpacity={0.8}
                onPress={() => {
                  setIsScheduled(true);
                  if (!scheduledAt) setScheduledAt(scheduledDate.toISOString());
                }}
                style={[
                  styles.scheduleOption,
                  isScheduled && styles.scheduleOptionActive,
                ]}
              >
                <Icon
                  name="calendar"
                  size={20}
                  color={isScheduled ? colors.neutral.white : colors.neutral[400]}
                />
                <Text
                  style={[
                    styles.scheduleOptionText,
                    isScheduled && styles.scheduleOptionTextActive,
                  ]}
                >
                  Schedule
                </Text>
              </TouchableOpacity>
            </View>

            {isScheduled && (
              <View style={{ marginTop: spacing[3] }}>
                <Text style={styles.inputLabel}>Start date & time</Text>
                <TouchableOpacity
                  style={[styles.input, styles.dateTimeTouchable, { marginTop: spacing[2] }]}
                  onPress={() => setShowDateTimePicker(true)}
                  activeOpacity={0.7}
                >
                  <Text style={styles.dateTimeText}>
                    {formatScheduledDateTime(scheduledDate)}
                  </Text>
                  <Icon name="calendar-outline" size={20} color={colors.neutral[400]} />
                </TouchableOpacity>
                {showDateTimePicker && (
                  <DateTimePicker
                    value={scheduledDate}
                    mode="datetime"
                    display={Platform.OS === 'ios' ? 'spinner' : 'default'}
                    onChange={onScheduledDateTimeChange}
                    minimumDate={new Date()}
                  />
                )}
                {Platform.OS === 'ios' && showDateTimePicker && (
                  <TouchableOpacity
                    style={styles.dateTimeDoneButton}
                    onPress={() => setShowDateTimePicker(false)}
                    activeOpacity={0.8}
                  >
                    <Text style={styles.dateTimeDoneText}>Done</Text>
                  </TouchableOpacity>
                )}
              </View>
            )}
          </View>

          {/* Products Section */}
          <View style={styles.productsSection}>
            <View style={styles.sectionHeader}>
              <Text style={styles.sectionTitle}>Products</Text>
              <TouchableOpacity
                style={styles.addButton}
                onPress={handleAddProduct}
                activeOpacity={0.8}
              >
                <Icon name="add-circle" size={20} color={colors.neutral.white} />
                <Text style={styles.addButtonText}>Add</Text>
              </TouchableOpacity>
            </View>

            {products.length === 0 ? (
              <View style={styles.emptyProducts}>
                <Icon name="cube-outline" size={48} color={colors.neutral[400]} />
                <Text style={styles.emptyProductsText}>
                  No products added yet. Add products to auction during your live session.
                </Text>
              </View>
            ) : (
              <ScrollView horizontal showsHorizontalScrollIndicator={false}>
                {products.map((product) => (
                  <View key={product.id} style={styles.productPreview}>
                    {product.image ? (
                      <Image source={{ uri: product.image }} style={styles.productPreviewImage} />
                    ) : (
                      <View style={styles.productPreviewImagePlaceholder}>
                        <Icon name="cube-outline" size={24} color={colors.neutral[400]} />
                      </View>
                    )}
                    <Text style={styles.productPreviewName} numberOfLines={1}>
                      {product.name}
                    </Text>
                    <Text style={styles.productPreviewPrice}>{`$${product.price.toFixed(2)}`}</Text>
                  </View>
                ))}
              </ScrollView>
            )}
          </View>

          {/* Start / Schedule Live Button */}
          <TouchableOpacity
            style={styles.startButton}
            onPress={handleStartLive}
            activeOpacity={0.9}
            disabled={
              !title.trim() || (isScheduled && !scheduledAt.trim())
            }
          >
            <View
              style={[
                styles.startButtonInner,
                !title.trim() || (isScheduled && !scheduledAt.trim())
                  ? styles.startButtonInnerDisabled
                  : styles.startButtonInnerEnabled,
              ]}
            >
              <View style={styles.startButtonContent}>
                <Icon
                  name={isScheduled ? 'calendar' : 'radio'}
                  size={24}
                  color={colors.neutral.white}
                />
                <Text style={styles.startButtonText}>
                  {isScheduled ? 'Schedule Live Stream' : 'Start Live Stream'}
                </Text>
              </View>
            </View>
          </TouchableOpacity>
        </ScrollView>
      </SafeAreaView>

      {/* Product Modal */}
      <Modal
        visible={showProductModal}
        transparent
        animationType="slide"
        onRequestClose={() => setShowProductModal(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Add Product</Text>
              <TouchableOpacity
                onPress={() => setShowProductModal(false)}
                style={styles.modalClose}
              >
                <Icon name="close" size={24} color={colors.neutral.black} />
              </TouchableOpacity>
            </View>

            <ScrollView showsVerticalScrollIndicator={false}>
              <View style={styles.modalInputSection}>
                <Text style={styles.modalInputLabel}>Product Name *</Text>
                <TextInput
                  style={styles.modalInput}
                  value={newProduct.name}
                  onChangeText={(text) => setNewProduct({ ...newProduct, name: text })}
                  placeholder="Enter product name"
                />
              </View>

              <View style={styles.modalInputSection}>
                <Text style={styles.modalInputLabel}>Price *</Text>
                <TextInput
                  style={styles.modalInput}
                  value={newProduct.price}
                  onChangeText={(text) => setNewProduct({ ...newProduct, price: text })}
                  keyboardType="decimal-pad"
                  placeholder="0.00"
                />
              </View>

              <View style={styles.modalInputSection}>
                <Text style={styles.modalInputLabel}>Category</Text>
                <TextInput
                  style={styles.modalInput}
                  value={newProduct.category}
                  onChangeText={(text) => setNewProduct({ ...newProduct, category: text })}
                  placeholder="e.g. food, clothing, tech"
                />
              </View>

              <View style={styles.modalInputSection}>
                <Text style={styles.modalInputLabel}>Description</Text>
                <TextInput
                  style={[styles.modalInput, styles.modalTextArea]}
                  value={newProduct.description}
                  onChangeText={(text) => setNewProduct({ ...newProduct, description: text })}
                  placeholder="Product description"
                  multiline
                  numberOfLines={3}
                />
              </View>

              <View style={styles.modalInputSection}>
                <Text style={styles.modalInputLabel}>Product Image</Text>
                <TouchableOpacity
                  style={styles.imagePickerButton}
                  onPress={handleSelectProductImage}
                  activeOpacity={0.8}
                >
                  {newProduct.image ? (
                    <Image source={{ uri: newProduct.image }} style={styles.selectedImage} />
                  ) : (
                    <View style={styles.imagePickerPlaceholder}>
                      <Icon name="image-outline" size={32} color={colors.neutral[400]} />
                      <Text style={styles.imagePickerText}>Select Image</Text>
                    </View>
                  )}
                </TouchableOpacity>
              </View>

              <TouchableOpacity
                style={styles.saveButton}
                onPress={handleSaveProduct}
                activeOpacity={0.8}
              >
                <View style={styles.saveButtonInner}>
                  <Text style={styles.saveButtonText}>Save Product</Text>
                </View>
              </TouchableOpacity>
            </ScrollView>
          </View>
        </View>
      </Modal>
    </LinearGradient>
    </KeyboardAvoidingView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  safeArea: {
    flex: 1,
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    padding: spacing[4],
    paddingBottom: spacing[16],
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: spacing[6],
  },
  backButton: {
    width: 40,
    height: 40,
    borderRadius: borderRadius.full,
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerTitle: {
    ...typography.styles.h4,
    color: colors.neutral.white,
    fontWeight: '700',
  },
  inputSection: {
    marginBottom: spacing[4],
  },
  inputLabel: {
    ...typography.styles.body,
    color: colors.neutral.white,
    marginBottom: spacing[2],
    fontWeight: '600',
  },
  inputHelpText: {
    ...typography.styles.caption,
    color: colors.neutral[400],
  },
  scheduleRow: {
    flexDirection: 'row',
    gap: spacing[3],
    marginTop: spacing[2],
  },
  scheduleOption: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing[2],
    paddingVertical: spacing[3],
    paddingHorizontal: spacing[4],
    borderRadius: borderRadius.lg,
    backgroundColor: 'rgba(255, 255, 255, 0.08)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.15)',
  },
  scheduleOptionActive: {
    backgroundColor: 'rgba(239, 68, 68, 0.25)',
    borderColor: 'rgba(239, 68, 68, 0.5)',
  },
  scheduleOptionText: {
    ...typography.styles.body,
    color: colors.neutral[400],
    fontWeight: '600',
  },
  scheduleOptionTextActive: {
    color: colors.neutral.white,
  },
  dateTimeTouchable: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  dateTimeText: {
    ...typography.styles.body,
    color: colors.neutral.white,
  },
  dateTimeDoneButton: {
    marginTop: spacing[3],
    paddingVertical: spacing[3],
    alignItems: 'center',
    backgroundColor: colors.error[500],
    borderRadius: borderRadius.lg,
  },
  dateTimeDoneText: {
    ...typography.styles.body,
    color: colors.neutral.white,
    fontWeight: '600',
  },
  input: {
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
    borderRadius: borderRadius.lg,
    padding: spacing[4],
    color: colors.neutral.white,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.2)',
  },
  textArea: {
    minHeight: 100,
    textAlignVertical: 'top',
  },
  productsSection: {
    marginBottom: spacing[6],
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: spacing[3],
  },
  sectionTitle: {
    ...typography.styles.h6,
    color: colors.neutral.white,
    fontWeight: '700',
  },
  addButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    paddingHorizontal: spacing[3],
    paddingVertical: spacing[2],
    borderRadius: borderRadius.full,
    gap: spacing[1],
  },
  addButtonText: {
    ...typography.styles.bodySmall,
    color: colors.neutral.white,
    fontWeight: '600',
  },
  emptyProducts: {
    alignItems: 'center',
    padding: spacing[6],
    backgroundColor: 'rgba(255, 255, 255, 0.05)',
    borderRadius: borderRadius.xl,
  },
  emptyProductsText: {
    ...typography.styles.body,
    color: colors.neutral[400],
    textAlign: 'center',
    marginTop: spacing[3],
  },
  productPreview: {
    width: 120,
    marginRight: spacing[3],
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
    borderRadius: borderRadius.lg,
    padding: spacing[2],
  },
  productPreviewImage: {
    width: '100%',
    height: 100,
    borderRadius: borderRadius.base,
    marginBottom: spacing[2],
  },
  productPreviewImagePlaceholder: {
    width: '100%',
    height: 100,
    borderRadius: borderRadius.base,
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing[2],
  },
  productPreviewName: {
    ...typography.styles.bodySmall,
    color: colors.neutral.white,
    fontWeight: '600',
    marginBottom: spacing[1],
  },
  productPreviewPrice: {
    ...typography.styles.bodySmall,
    color: colors.accent.teal,
    fontWeight: '700',
  },
  startButton: {
    borderRadius: borderRadius.lg,
    overflow: 'hidden',
    marginTop: spacing[4],
  },
  startButtonInner: {
    paddingVertical: spacing[4],
    paddingHorizontal: spacing[6],
  },
  startButtonInnerDisabled: {
    backgroundColor: colors.neutral[600],
  },
  startButtonInnerEnabled: {
    backgroundColor: colors.error[500],
  },
  startButtonContent: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing[2],
  },
  startButtonText: {
    ...typography.styles.button,
    color: colors.neutral.white,
    fontSize: 18,
    fontWeight: '700',
  },
  // Live View Styles
  cameraContainer: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: colors.neutral.black,
  },
  cameraPreview: {
    flex: 1,
    width: '100%',
    height: '100%',
  },
  cameraDisabled: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.neutral[900],
  },
  cameraDisabledText: {
    ...typography.styles.body,
    color: colors.neutral.white,
    marginTop: spacing[2],
  },
  // Top Bar Styles
  topBar: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: spacing[4],
    paddingTop: spacing[2],
    paddingBottom: spacing[2],
  },
  liveIndicator: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(239, 68, 68, 0.9)',
    paddingHorizontal: spacing[3],
    paddingVertical: spacing[2],
    borderRadius: borderRadius.full,
    gap: spacing[2],
    ...shadows.md,
  },
  liveDot: {
    width: 8,
    height: 8,
    borderRadius: borderRadius.full,
    backgroundColor: colors.neutral.white,
  },
  liveText: {
    ...typography.styles.caption,
    color: colors.neutral.white,
    fontWeight: '800',
    letterSpacing: 1.5,
    fontSize: 11,
  },
  viewerCount: {
    ...typography.styles.caption,
    color: colors.neutral.white,
    fontWeight: '600',
    fontSize: 11,
    marginLeft: spacing[1],
  },
  durationContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    paddingHorizontal: spacing[3],
    paddingVertical: spacing[2],
    borderRadius: borderRadius.full,
    gap: spacing[2],
  },
  duration: {
    ...typography.styles.bodySmall,
    color: colors.neutral.white,
    fontWeight: '700',
    fontSize: 13,
  },
  // Right Side Controls
  rightControls: {
    position: 'absolute',
    right: spacing[4],
    top: '50%',
    transform: [{ translateY: -120 }],
    alignItems: 'center',
    gap: spacing[3],
  },
  rightControlButton: {
    marginBottom: spacing[1],
  },
  controlButtonInner: {
    width: 56,
    height: 56,
    borderRadius: borderRadius.full,
    backgroundColor: 'rgba(0, 0, 0, 0.4)',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1.5,
    borderColor: 'rgba(255, 255, 255, 0.2)',
  },
  controlButtonActive: {
    backgroundColor: 'rgba(239, 68, 68, 0.6)',
    borderColor: 'rgba(255, 255, 255, 0.3)',
  },
  endLiveButton: {
    marginTop: spacing[2],
  },
  endLiveButtonInner: {
    width: 56,
    height: 56,
    borderRadius: borderRadius.full,
    backgroundColor: colors.error[500],
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: 'rgba(255, 255, 255, 0.3)',
    ...shadows.lg,
  },
  // Bottom Bar
  bottomBar: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    paddingBottom: spacing[4],
    paddingTop: spacing[3],
    backgroundColor: 'rgba(0, 0, 0, 0.3)',
  },
  productsScroll: {
    paddingHorizontal: spacing[4],
    paddingBottom: spacing[1],
    alignItems: 'center',
  },
  productCard: {
    width: 100,
    marginRight: spacing[2],
    backgroundColor: 'rgba(255, 255, 255, 0.12)',
    borderRadius: borderRadius.lg,
    padding: spacing[2],
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.15)',
    position: 'relative',
    overflow: 'hidden',
  },
  productImage: {
    width: '100%',
    height: 80,
    borderRadius: borderRadius.base,
    marginBottom: spacing[2],
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
  },
  productImagePlaceholder: {
    width: '100%',
    height: 80,
    borderRadius: borderRadius.base,
    backgroundColor: 'rgba(255, 255, 255, 0.08)',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing[2],
  },
  productInfo: {
    flex: 1,
  },
  productName: {
    ...typography.styles.caption,
    color: colors.neutral.white,
    fontWeight: '600',
    fontSize: 11,
    marginBottom: 2,
  },
  productPrice: {
    ...typography.styles.caption,
    color: colors.accent.teal,
    fontWeight: '800',
    fontSize: 12,
  },
  auctionBadge: {
    position: 'absolute',
    top: spacing[2],
    right: spacing[2],
    width: 20,
    height: 20,
    borderRadius: borderRadius.full,
    backgroundColor: colors.error[500],
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1.5,
    borderColor: colors.neutral.white,
  },
  startAuctionBadge: {
    position: 'absolute',
    top: spacing[2],
    right: spacing[2],
    width: 20,
    height: 20,
    borderRadius: borderRadius.full,
    backgroundColor: 'rgba(0, 212, 170, 0.2)',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: colors.accent.teal,
  },
  addProductButton: {
    width: 100,
    alignItems: 'center',
    justifyContent: 'center',
  },
  addProductButtonInner: {
    width: 80,
    height: 80,
    borderRadius: borderRadius.lg,
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: 'rgba(255, 255, 255, 0.3)',
    borderStyle: 'dashed',
    marginBottom: spacing[1],
  },
  addProductText: {
    ...typography.styles.caption,
    color: colors.neutral.white,
    fontWeight: '600',
    fontSize: 11,
  },
  // Modal Styles
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.7)',
    justifyContent: 'flex-end',
  },
  modalContent: {
    backgroundColor: colors.neutral.white,
    borderTopLeftRadius: borderRadius['2xl'],
    borderTopRightRadius: borderRadius['2xl'],
    padding: spacing[6],
    maxHeight: height * 0.9,
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: spacing[4],
  },
  modalTitle: {
    ...typography.styles.h5,
    color: colors.neutral.black,
    fontWeight: '700',
  },
  modalClose: {
    padding: spacing[2],
  },
  modalInputSection: {
    marginBottom: spacing[4],
  },
  modalInputLabel: {
    ...typography.styles.body,
    color: colors.neutral.black,
    marginBottom: spacing[2],
    fontWeight: '600',
  },
  modalInput: {
    backgroundColor: colors.neutral[50],
    borderRadius: borderRadius.lg,
    padding: spacing[4],
    color: colors.neutral.black,
    borderWidth: 1,
    borderColor: colors.neutral[200],
  },
  modalTextArea: {
    minHeight: 80,
    textAlignVertical: 'top',
  },
  imagePickerButton: {
    width: '100%',
    height: 200,
    borderRadius: borderRadius.lg,
    overflow: 'hidden',
  },
  selectedImage: {
    width: '100%',
    height: '100%',
  },
  imagePickerPlaceholder: {
    width: '100%',
    height: '100%',
    backgroundColor: colors.neutral[100],
    alignItems: 'center',
    justifyContent: 'center',
  },
  imagePickerText: {
    ...typography.styles.body,
    color: colors.neutral[400],
    marginTop: spacing[2],
  },
  saveButton: {
    borderRadius: borderRadius.lg,
    overflow: 'hidden',
    marginTop: spacing[2],
  },
  saveButtonInner: {
    paddingVertical: spacing[4],
    paddingHorizontal: spacing[6],
    alignItems: 'center',
    backgroundColor: '#1a1a1a',
  },
  saveButtonText: {
    ...typography.styles.button,
    color: colors.neutral.white,
    fontWeight: '700',
  },
  // Auction Modal Styles
  auctionProductInfo: {
    alignItems: 'center',
    marginBottom: spacing[4],
  },
  auctionProductImage: {
    width: 120,
    height: 120,
    borderRadius: borderRadius.lg,
    marginBottom: spacing[3],
  },
  auctionProductImagePlaceholder: {
    width: 120,
    height: 120,
    borderRadius: borderRadius.lg,
    backgroundColor: colors.neutral[100],
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing[3],
  },
  auctionProductName: {
    ...typography.styles.h6,
    color: colors.neutral.black,
    marginBottom: spacing[1],
  },
  auctionProductPrice: {
    ...typography.styles.body,
    color: colors.neutral[600],
  },
  bidInputContainer: {
    marginBottom: spacing[4],
  },
  bidLabel: {
    ...typography.styles.body,
    color: colors.neutral.black,
    marginBottom: spacing[2],
    fontWeight: '600',
  },
  bidInput: {
    backgroundColor: colors.neutral[50],
    borderRadius: borderRadius.lg,
    padding: spacing[4],
    color: colors.neutral.black,
    borderWidth: 1,
    borderColor: colors.neutral[200],
    fontSize: 24,
    fontWeight: '700',
  },
  placeBidButton: {
    borderRadius: borderRadius.lg,
    overflow: 'hidden',
  },
  placeBidButtonGradient: {
    paddingVertical: spacing[4],
    paddingHorizontal: spacing[6],
    alignItems: 'center',
  },
  placeBidButtonText: {
    ...typography.styles.button,
    color: colors.neutral.white,
    fontWeight: '700',
  },
  // Permission Request Styles
  permissionContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: spacing[6],
  },
  permissionIconContainer: {
    width: 120,
    height: 120,
    borderRadius: borderRadius.full,
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing[6],
    borderWidth: 2,
    borderColor: 'rgba(255, 255, 255, 0.2)',
  },
  permissionTitle: {
    ...typography.styles.h3,
    color: colors.neutral.white,
    fontWeight: '800',
    marginBottom: spacing[3],
    textAlign: 'center',
  },
  permissionDescription: {
    ...typography.styles.body,
    color: colors.neutral[300],
    textAlign: 'center',
    marginBottom: spacing[8],
    lineHeight: 24,
  },
  permissionButton: {
    borderRadius: borderRadius.lg,
    overflow: 'hidden',
    width: '100%',
    marginBottom: spacing[4],
  },
  permissionButtonGradient: {
    paddingVertical: spacing[4],
    paddingHorizontal: spacing[6],
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing[2],
  },
  permissionButtonText: {
    ...typography.styles.button,
    color: colors.neutral.white,
    fontWeight: '700',
    fontSize: 16,
  },
  backButtonPermission: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: spacing[3],
    gap: spacing[2],
  },
  backButtonText: {
    ...typography.styles.body,
    color: colors.neutral.white,
    fontWeight: '600',
  },
  // Comments Sidebar
  commentsContainer: {
    position: 'absolute',
    left: spacing[4],
    bottom: 200,
    width: width * 0.7,
    maxHeight: 300,
  },
  commentsScroll: {
    flex: 1,
  },
  commentsContent: {
    paddingBottom: spacing[2],
  },
  commentBubble: {
    backgroundColor: 'rgba(0, 0, 0, 0.6)',
    borderRadius: borderRadius.lg,
    padding: spacing[2],
    marginBottom: spacing[2],
    borderLeftWidth: 3,
    borderLeftColor: colors.accent.teal,
  },
  commentUserTeal: {
    ...typography.styles.caption,
    color: colors.accent.teal,
    fontWeight: '700',
    fontSize: 11,
    marginBottom: 2,
  },
  commentText: {
    ...typography.styles.bodySmall,
    color: colors.neutral.white,
    fontSize: 12,
  },
  // Notification Pop-ups
  notificationsContainer: {
    position: 'absolute',
    top: 100,
    left: spacing[4],
    right: spacing[4],
    alignItems: 'flex-start',
  },
  notificationPopUp: {
    marginBottom: spacing[2],
    width: '100%',
  },
  notificationPopUpContent: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(0, 0, 0, 0.8)',
    borderRadius: borderRadius.lg,
    padding: spacing[3],
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.2)',
    ...shadows.lg,
  },
  notificationPopUpBid: {
    backgroundColor: 'rgba(239, 68, 68, 0.9)',
    borderColor: 'rgba(255, 255, 255, 0.3)',
  },
  notificationIcon: {
    marginRight: spacing[2],
  },
  notificationPopUpText: {
    ...typography.styles.bodySmall,
    color: colors.neutral.white,
    fontWeight: '600',
    flex: 1,
    fontSize: 13,
  },
  // Auction Details Styles
  bidInfoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 2,
    gap: 4,
  },
  bidCount: {
    ...typography.styles.caption,
    color: colors.accent.teal,
    fontSize: 10,
    fontWeight: '600',
  },
  highestBidderText: {
    ...typography.styles.caption,
    color: colors.neutral[300],
    fontSize: 9,
    marginTop: 2,
    fontStyle: 'italic',
  },
  currentBidContainer: {
    alignItems: 'center',
    marginTop: spacing[2],
    padding: spacing[3],
    backgroundColor: colors.neutral[50],
    borderRadius: borderRadius.lg,
  },
  currentBidLabel: {
    ...typography.styles.caption,
    color: colors.neutral[600],
    fontSize: 12,
    marginBottom: spacing[1],
  },
  currentBidAmount: {
    ...typography.styles.h4,
    color: colors.error[500],
    fontWeight: '800',
    fontSize: 28,
  },
  highestBidder: {
    ...typography.styles.bodySmall,
    color: colors.neutral[500],
    marginTop: spacing[1],
    fontSize: 12,
  },
  bidsSection: {
    marginTop: spacing[4],
    flex: 1,
  },
  bidsSectionTitle: {
    ...typography.styles.h6,
    color: colors.neutral.black,
    fontWeight: '700',
    marginBottom: spacing[3],
  },
  bidsList: {
    maxHeight: 300,
  },
  bidItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: spacing[3],
    marginBottom: spacing[2],
    backgroundColor: colors.neutral[50],
    borderRadius: borderRadius.lg,
    borderWidth: 1,
    borderColor: colors.neutral[200],
  },
  bidItemHighest: {
    backgroundColor: 'rgba(0, 212, 170, 0.1)',
    borderWidth: 2,
    borderColor: colors.accent.teal,
  },
  bidItemLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  bidRankBadge: {
    width: 32,
    height: 32,
    borderRadius: borderRadius.full,
    backgroundColor: colors.neutral[300],
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: spacing[2],
  },
  bidRankBadgeFirst: {
    backgroundColor: colors.accent.teal,
  },
  bidRankText: {
    ...typography.styles.caption,
    color: colors.neutral.white,
    fontWeight: '700',
    fontSize: 12,
  },
  bidItemInfo: {
    flex: 1,
  },
  bidderNameRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing[1],
  },
  bidderName: {
    ...typography.styles.body,
    color: colors.neutral.black,
    fontWeight: '600',
    fontSize: 14,
  },
  bidderNameHighest: {
    color: colors.accent.teal,
    fontWeight: '800',
    fontSize: 15,
  },
  winnerBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.accent.teal,
    paddingHorizontal: spacing[2],
    paddingVertical: 2,
    borderRadius: borderRadius.full,
    gap: 4,
  },
  winnerBadgeText: {
    ...typography.styles.caption,
    color: colors.neutral.white,
    fontWeight: '800',
    fontSize: 9,
    letterSpacing: 0.5,
  },
  bidAmountContainer: {
    alignItems: 'flex-end',
  },
  bidTime: {
    ...typography.styles.caption,
    color: colors.neutral[500],
    fontSize: 11,
    marginTop: 2,
  },
  bidAmount: {
    ...typography.styles.h6,
    color: colors.neutral[700],
    fontWeight: '700',
    fontSize: 16,
  },
  bidAmountFirst: {
    color: colors.accent.teal,
    fontSize: 18,
  },
  noBidsContainer: {
    alignItems: 'center',
    padding: spacing[6],
  },
  noBidsText: {
    ...typography.styles.h6,
    color: colors.neutral[600],
    marginTop: spacing[2],
    fontWeight: '600',
  },
  noBidsSubtext: {
    ...typography.styles.bodySmall,
    color: colors.neutral[500],
    marginTop: spacing[1],
  },
  sellButton: {
    borderRadius: borderRadius.lg,
    overflow: 'hidden',
    marginTop: spacing[4],
  },
  sellButtonInner: {
    paddingVertical: spacing[4],
    paddingHorizontal: spacing[6],
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing[2],
    backgroundColor: colors.accent.teal,
  },
  sellButtonText: {
    ...typography.styles.button,
    color: colors.neutral.white,
    fontWeight: '800',
    fontSize: 16,
  },
  startAuctionButton: {
    borderRadius: borderRadius.lg,
    overflow: 'hidden',
    marginTop: spacing[4],
    width: '100%',
  },
  startAuctionButtonInner: {
    paddingVertical: spacing[3],
    paddingHorizontal: spacing[6],
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing[2],
    backgroundColor: '#1a1a1a',
  },
  startAuctionButtonText: {
    ...typography.styles.button,
    color: colors.neutral.white,
    fontWeight: '700',
  },
  // Bidder Pop-up Styles - TikTok Gift Style
  bidderPopUpsContainer: {
    position: 'absolute',
    bottom: 250,
    right: spacing[4],
    width: width * 0.75,
    alignItems: 'flex-end',
    zIndex: 1000,
  },
  bidderPopUpContainer: {
    marginBottom: spacing[2],
    width: '100%',
  },
  bidderPopUpContent: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: 'rgba(0, 0, 0, 0.85)',
    borderRadius: borderRadius.xl,
    padding: spacing[3],
    paddingRight: spacing[4],
    borderLeftWidth: 4,
    borderLeftColor: colors.accent.teal,
    ...shadows.lg,
  },
  bidderPopUpLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
    marginRight: spacing[2],
  },
  bidderAvatarContainer: {
    width: 40,
    height: 40,
    borderRadius: borderRadius.full,
    backgroundColor: colors.accent.teal,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: spacing[2],
    borderWidth: 2,
    borderColor: 'rgba(255, 255, 255, 0.3)',
  },
  bidderInfo: {
    flex: 1,
  },
  bidderPopUpName: {
    ...typography.styles.body,
    color: colors.neutral.white,
    fontWeight: '700',
    fontSize: 14,
    marginBottom: 2,
  },
  bidderPopUpProduct: {
    ...typography.styles.caption,
    color: colors.neutral[400],
    fontSize: 11,
  },
  bidderPopUpRight: {
    alignItems: 'flex-end',
  },
  bidderAmountContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(0, 212, 170, 0.2)',
    paddingHorizontal: spacing[3],
    paddingVertical: spacing[2],
    borderRadius: borderRadius.full,
    gap: spacing[1],
    borderWidth: 1,
    borderColor: 'rgba(0, 212, 170, 0.4)',
  },
  bidderPopUpAmount: {
    ...typography.styles.h6,
    color: colors.accent.teal,
    fontWeight: '800',
    fontSize: 16,
  },
  // Comments Overlay Styles
  commentsOverlay: {
    position: 'absolute',
    left: spacing[4],
    bottom: 200,
    width: width * 0.7,
    maxHeight: height * 0.4,
    zIndex: 999,
  },
  commentsScrollView: {
    flex: 1,
  },
  commentsScrollContent: {
    paddingBottom: spacing[2],
  },
  commentItem: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    marginBottom: spacing[2],
    backgroundColor: 'rgba(0, 0, 0, 0.6)',
    borderRadius: borderRadius.lg,
    padding: spacing[2],
    paddingRight: spacing[3],
    maxWidth: '100%',
  },
  commentAvatar: {
    width: 32,
    height: 32,
    borderRadius: borderRadius.full,
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: spacing[2],
    flexShrink: 0,
  },
  commentAvatarEmoji: {
    fontSize: 18,
  },
  commentContent: {
    flex: 1,
    flexShrink: 1,
  },
  commentUser: {
    ...typography.styles.caption,
    color: colors.neutral.white,
    fontWeight: '700',
    fontSize: 12,
    marginBottom: 2,
  },
  commentMessage: {
    ...typography.styles.body,
    color: colors.neutral.white,
    fontSize: 13,
    lineHeight: 18,
  },
});

