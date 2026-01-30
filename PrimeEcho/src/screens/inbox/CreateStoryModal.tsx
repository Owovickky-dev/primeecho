/**
 * Create Story Modal - Web3 design: glass, teal/cyan accents, dark gradients, async upload
 * Full preview (image/video), caption; upload runs in background while preview stays visible
 */

import React, { useState, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Modal,
  TouchableOpacity,
  TextInput,
  Image,
  ActivityIndicator,
  Alert,
  Dimensions,
  StatusBar,
  Platform,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import Icon from 'react-native-vector-icons/Ionicons';
import Video from 'react-native-video';
import { launchImageLibrary, launchCamera, type Asset } from 'react-native-image-picker';
import { colors, typography, spacing, borderRadius } from '../../theme';
import * as Haptics from 'react-native-haptic-feedback';
import { storyService } from '../../services';

const { width: SCREEN_WIDTH, height: SCREEN_HEIGHT } = Dimensions.get('window');
const PREVIEW_HEIGHT = Math.min(SCREEN_HEIGHT * 0.7, 520);

const WEB3_GLASS = 'rgba(22, 27, 34, 0.85)';
const WEB3_GLASS_BORDER = 'rgba(0, 229, 255, 0.25)';
const WEB3_GLOW = 'rgba(0, 212, 170, 0.15)';

interface CreateStoryModalProps {
  visible: boolean;
  onClose: () => void;
  onSuccess: () => void;
}

type PostStatus = 'idle' | 'posting' | 'posted';

export const CreateStoryModal: React.FC<CreateStoryModalProps> = ({
  visible,
  onClose,
  onSuccess,
}) => {
  const [caption, setCaption] = useState('');
  const [media, setMedia] = useState<Asset | null>(null);
  const [postStatus, setPostStatus] = useState<PostStatus>('idle');
  const postedRef = useRef(false);

  const pickFromGallery = () => {
    Haptics.trigger('impactLight');
    launchImageLibrary(
      { mediaType: 'mixed', quality: 0.9 },
      (res) => {
        if (res.didCancel || !res.assets?.[0]) return;
        setMedia(res.assets[0]);
      }
    );
  };

  const pickFromCamera = () => {
    Haptics.trigger('impactLight');
    launchCamera(
      { mediaType: 'mixed', quality: 0.9, saveToPhotos: false },
      (res) => {
        if (res.didCancel || !res.assets?.[0]) return;
        setMedia(res.assets[0]);
      }
    );
  };

  const reset = () => {
    setCaption('');
    setMedia(null);
    setPostStatus('idle');
    postedRef.current = false;
  };

  const handleClose = () => {
    if (postStatus !== 'posting') {
      reset();
      onClose();
    }
  };

  const handleSubmit = async () => {
    if (!media?.uri) {
      Alert.alert('Add media', 'Choose a photo or video from gallery or camera.');
      return;
    }
    if (postedRef.current) return;
    setPostStatus('posting');
    try {
      const type = media.type ?? 'image/jpeg';
      const name = media.fileName ?? (type.startsWith('video/') ? 'video.mp4' : 'media.jpg');
      await storyService.createStory({
        caption: caption.trim(),
        media: { uri: media.uri, name, type },
      });
      postedRef.current = true;
      setPostStatus('posted');
      onSuccess();
      setTimeout(() => {
        reset();
        onClose();
      }, 600);
    } catch (e: any) {
      setPostStatus('idle');
      Alert.alert('Could not post story', e?.message ?? 'Try again.');
    }
  };

  const isVideo = media?.type?.startsWith('video/');
  const hasMedia = !!media?.uri;

  return (
    <Modal
      visible={visible}
      animationType="slide"
      transparent
      statusBarTranslucent
      onRequestClose={handleClose}
    >
      <StatusBar barStyle="light-content" backgroundColor="transparent" translucent />
      <View style={styles.overlayWrap}>
        <SafeAreaView style={styles.safeArea} edges={['top', 'bottom']}>
        <View style={styles.sheet}>
          {/* Top bar - Web3 glass */}
          <View style={styles.topBar}>
            <TouchableOpacity onPress={handleClose} disabled={postStatus === 'posting'} style={styles.topBarBtn} hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}>
              <View style={styles.iconCircle}>
                <Icon name="close" size={22} color={colors.neutral[300]} />
              </View>
            </TouchableOpacity>
            <Text style={styles.topBarTitle}>NEW STORY</Text>
            <TouchableOpacity
              onPress={handleSubmit}
              disabled={!hasMedia || postStatus === 'posting'}
              style={styles.topBarBtn}
              hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}
            >
              {postStatus === 'posting' ? (
                <View style={styles.sendPill}>
                  <ActivityIndicator size="small" color={colors.accent.cyan} />
                </View>
              ) : postStatus === 'posted' ? (
                <View style={[styles.sendPill, styles.sendPillSuccess]}>
                  <Icon name="checkmark" size={20} color={colors.neutral.black} />
                </View>
              ) : (
                <View style={[styles.sendPill, hasMedia ? styles.sendPillActive : styles.sendPillDisabled]}>
                  <Text style={[styles.sendText, !hasMedia && styles.sendTextDisabled]}>SEND</Text>
                </View>
              )}
            </TouchableOpacity>
          </View>

          {/* Preview area - glass with cyan border */}
          <View style={styles.previewContainer}>
            {hasMedia ? (
              <View style={styles.previewWrapper}>
                {isVideo ? (
                  <Video
                    source={{ uri: media.uri! }}
                    style={styles.previewMedia}
                    resizeMode="cover"
                    repeat
                    paused={false}
                    muted={false}
                    onError={(e) => console.warn('Story video preview:', e)}
                  />
                ) : (
                  <Image source={{ uri: media.uri! }} style={styles.previewMedia} resizeMode="cover" />
                )}
                <TouchableOpacity style={styles.changeBtn} onPress={pickFromGallery} disabled={postStatus === 'posting'}>
                  <Icon name="camera-reverse-outline" size={18} color={colors.accent.cyan} />
                  <Text style={styles.changeBtnText}>Change</Text>
                </TouchableOpacity>
                {(postStatus === 'posting' || postStatus === 'posted') && (
                  <View style={styles.postingOverlay}>
                    <View style={styles.postingCard}>
                      <View style={styles.postingCardInner}>
                        {postStatus === 'posting' ? (
                          <>
                            <ActivityIndicator size="large" color={colors.accent.cyan} />
                            <Text style={styles.postingText}>Minting...</Text>
                            <Text style={styles.postingHint}>Preview stays visible</Text>
                          </>
                        ) : (
                          <>
                            <View style={styles.postedIconWrap}>
                              <Icon name="checkmark" size={36} color={colors.accent.teal} />
                            </View>
                            <Text style={styles.postingText}>Posted</Text>
                          </>
                        )}
                      </View>
                    </View>
                  </View>
                )}
              </View>
            ) : (
              <View style={styles.mediaPlaceholder}>
                <View style={styles.placeholderIconWrap}>
                  <Icon name="images-outline" size={48} color={colors.accent.cyan} />
                </View>
                <Text style={styles.mediaHint}>Add photo or video</Text>
                <Text style={styles.mediaSubhint}>Gallery or camera</Text>
                <View style={styles.sourceRow}>
                  <TouchableOpacity style={styles.sourceBtn} onPress={pickFromGallery} activeOpacity={0.85}>
                    <View style={[styles.sourceBtnInner, styles.sourceBtnInnerGallery]}>
                      <Icon name="images" size={24} color={colors.accent.cyan} />
                      <Text style={styles.sourceBtnText}>Gallery</Text>
                    </View>
                  </TouchableOpacity>
                  <TouchableOpacity style={styles.sourceBtn} onPress={pickFromCamera} activeOpacity={0.85}>
                    <View style={[styles.sourceBtnInner, styles.sourceBtnInnerCamera]}>
                      <Icon name="camera" size={24} color={colors.accent.teal} />
                      <Text style={styles.sourceBtnText}>Camera</Text>
                    </View>
                  </TouchableOpacity>
                </View>
              </View>
            )}
          </View>

          {hasMedia && (
            <View style={styles.captionBar}>
              <TextInput
                style={styles.captionInput}
                placeholder="Add a caption..."
                placeholderTextColor={colors.neutral[500]}
                value={caption}
                onChangeText={setCaption}
                multiline
                maxLength={150}
                editable={postStatus !== 'posting'}
              />
            </View>
          )}
        </View>
        </SafeAreaView>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  overlayWrap: {
    flex: 1,
    backgroundColor: colors.dark.background,
  },
  safeArea: {
    flex: 1,
  },
  sheet: {
    flex: 1,
    paddingTop: spacing[2],
  },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing[4],
    paddingVertical: spacing[3],
  },
  topBarBtn: {
    minWidth: 44,
    alignItems: 'center',
    justifyContent: 'center',
  },
  iconCircle: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: WEB3_GLASS,
    borderWidth: 1,
    borderColor: WEB3_GLASS_BORDER,
    alignItems: 'center',
    justifyContent: 'center',
  },
  topBarTitle: {
    ...typography.styles.h6,
    fontWeight: '800',
    color: colors.neutral.white,
    letterSpacing: 3,
  },
  sendPill: {
    paddingVertical: 10,
    paddingHorizontal: 20,
    borderRadius: 20,
    minWidth: 88,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sendPillActive: {
    backgroundColor: colors.accent.cyan,
  },
  sendPillDisabled: {
    backgroundColor: colors.neutral[700],
  },
  sendPillSuccess: {
    backgroundColor: colors.accent.teal,
  },
  sendText: {
    ...typography.styles.body,
    fontWeight: '800',
    color: colors.neutral.black,
    fontSize: 13,
    letterSpacing: 1.5,
  },
  sendTextDisabled: {
    color: colors.neutral[500],
  },
  previewContainer: {
    flex: 1,
    minHeight: PREVIEW_HEIGHT,
    marginHorizontal: spacing[4],
    borderRadius: 20,
    overflow: 'hidden',
    backgroundColor: WEB3_GLASS,
    borderWidth: 1,
    borderColor: WEB3_GLASS_BORDER,
    ...Platform.select({ ios: { shadowColor: colors.accent.cyan, shadowOffset: { width: 0, height: 0 }, shadowOpacity: 0.12, shadowRadius: 16 }, android: {} }),
  },
  previewWrapper: {
    flex: 1,
    position: 'relative',
  },
  previewMedia: {
    width: '100%',
    height: '100%',
    minHeight: PREVIEW_HEIGHT,
  },
  changeBtn: {
    position: 'absolute',
    bottom: spacing[3],
    right: spacing[3],
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing[2],
    paddingVertical: spacing[2],
    paddingHorizontal: spacing[3],
    borderRadius: borderRadius.full,
    backgroundColor: WEB3_GLASS,
    borderWidth: 1,
    borderColor: WEB3_GLASS_BORDER,
  },
  changeBtnText: {
    ...typography.styles.caption,
    fontWeight: '600',
    color: colors.accent.cyan,
  },
  postingOverlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(0,0,0,0.5)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  postingCard: {
    borderRadius: 20,
    padding: 2,
    backgroundColor: WEB3_GLOW,
    borderWidth: 1,
    borderColor: 'rgba(0,229,255,0.3)',
  },
  postingCardInner: {
    backgroundColor: WEB3_GLASS,
    paddingVertical: spacing[6],
    paddingHorizontal: spacing[8],
    borderRadius: 18,
    alignItems: 'center',
    gap: spacing[3],
    minWidth: 200,
  },
  postingText: {
    ...typography.styles.h6,
    color: colors.neutral.white,
    fontWeight: '700',
    letterSpacing: 1,
  },
  postingHint: {
    ...typography.styles.caption,
    color: colors.neutral[400],
  },
  postedIconWrap: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: WEB3_GLOW,
    borderWidth: 1,
    borderColor: 'rgba(0,212,170,0.4)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  captionBar: {
    paddingHorizontal: spacing[4],
    paddingVertical: spacing[3],
    paddingBottom: spacing[6],
  },
  captionInput: {
    ...typography.styles.body,
    color: colors.neutral.white,
    backgroundColor: WEB3_GLASS,
    borderRadius: 16,
    paddingHorizontal: spacing[4],
    paddingVertical: spacing[3],
    minHeight: 48,
    maxHeight: 100,
    textAlignVertical: 'top',
    borderWidth: 1,
    borderColor: WEB3_GLASS_BORDER,
  },
  mediaPlaceholder: {
    flex: 1,
    minHeight: PREVIEW_HEIGHT,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: spacing[6],
  },
  placeholderIconWrap: {
    width: 88,
    height: 88,
    borderRadius: 44,
    backgroundColor: WEB3_GLOW,
    borderWidth: 1,
    borderColor: 'rgba(0,229,255,0.2)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  mediaHint: {
    ...typography.styles.h6,
    color: colors.neutral.white,
    marginTop: spacing[4],
    letterSpacing: 0.5,
  },
  mediaSubhint: {
    ...typography.styles.caption,
    color: colors.neutral[500],
    marginTop: spacing[1],
  },
  sourceRow: {
    flexDirection: 'row',
    marginTop: spacing[6],
    gap: spacing[4],
  },
  sourceBtn: {
    flex: 1,
    borderRadius: 16,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: WEB3_GLASS_BORDER,
  },
  sourceBtnInner: {
    paddingVertical: spacing[4],
    paddingHorizontal: spacing[3],
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing[2],
    borderRadius: 15,
  },
  sourceBtnInnerGallery: {
    backgroundColor: WEB3_GLASS,
  },
  sourceBtnInnerCamera: {
    backgroundColor: WEB3_GLASS,
  },
  sourceBtnText: {
    ...typography.styles.body,
    fontWeight: '600',
    color: colors.neutral.white,
  },
});
