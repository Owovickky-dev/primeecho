/**
 * Outgoing ringback tone player.
 * Plays a looping ringback sound while the caller is in RINGING state.
 * Stops when call is answered, rejected, or ended.
 */

import React from 'react';
import { StyleSheet, View } from 'react-native';
import Video from 'react-native-video';

// Short looping ringback-style tone (neutral, works as audio-only).
const RINGBACK_URI =
  'https://cdn.pixabay.com/audio/2022/03/10/audio_3e38efe722.mp3';

interface RingbackPlayerProps {
  /** When true, plays ringback in a loop; when false, stops. */
  isPlaying: boolean;
}

export const RingbackPlayer: React.FC<RingbackPlayerProps> = ({ isPlaying }) => {
  return (
    <View style={styles.hidden} pointerEvents="none">
      <Video
        source={{ uri: RINGBACK_URI }}
        style={styles.audioOnly}
        repeat
        paused={!isPlaying}
        muted={false}
        resizeMode="contain"
      />
    </View>
  );
};

const styles = StyleSheet.create({
  hidden: {
    position: 'absolute',
    width: 1,
    height: 1,
    opacity: 0,
    overflow: 'hidden',
  },
  audioOnly: {
    width: 1,
    height: 1,
  },
});
