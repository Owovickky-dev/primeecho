/**
 * Comment Modal Component
 * Bottom sheet modal for displaying and adding comments
 */

import React, { useState, memo } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Modal,
  TouchableOpacity,
  ScrollView,
  TextInput,
  Image,
  Dimensions,
  useColorScheme,
} from 'react-native';
import Icon from 'react-native-vector-icons/Ionicons';
import { colors, typography, spacing, borderRadius, shadows } from '../../../theme';

const { height } = Dimensions.get('window');

export interface Comment {
  id: string;
  user: string;
  message: string;
  time: string;
  avatar?: string;
}

interface CommentModalProps {
  visible: boolean;
  onClose: () => void;
  comments: Comment[];
  onAddComment: (message: string) => void;
}

export const CommentModal: React.FC<CommentModalProps> = memo(({
  visible,
  onClose,
  comments,
  onAddComment,
}) => {
  const scheme = useColorScheme();
  const isDark = scheme === 'dark';
  const [newComment, setNewComment] = useState('');

  const handleSend = () => {
    if (!newComment.trim()) return;
    onAddComment(newComment.trim());
    setNewComment('');
  };

  return (
    <Modal
      visible={visible}
      transparent
      animationType="slide"
      onRequestClose={onClose}
    >
      <View style={styles.overlay}>
        <TouchableOpacity 
          style={styles.backdrop}
          activeOpacity={1}
          onPress={onClose}
        />
        <View style={[styles.content, { backgroundColor: isDark ? colors.dark.surface : colors.light.surface }]}>
          <View style={styles.header}>
            <Text style={[styles.title, { color: isDark ? colors.dark.text : colors.light.text }]}>
              Comments
            </Text>
            <TouchableOpacity onPress={onClose} style={styles.closeButton}>
              <Icon name="close" size={24} color={isDark ? colors.dark.text : colors.light.text} />
            </TouchableOpacity>
          </View>

          <ScrollView 
            style={styles.commentsList}
            showsVerticalScrollIndicator={false}
            contentContainerStyle={styles.commentsListContent}
          >
            {comments.length === 0 ? (
              <View style={styles.emptyContainer}>
                <Icon name="chatbubble-outline" size={48} color={isDark ? colors.neutral[500] : colors.neutral[400]} />
                <Text style={[styles.emptyText, { color: isDark ? colors.neutral[400] : colors.neutral[600] }]}>
                  No comments yet
                </Text>
                <Text style={[styles.emptySubtext, { color: isDark ? colors.neutral[500] : colors.neutral[500] }]}>
                  Be the first to comment!
                </Text>
              </View>
            ) : (
              comments.map((comment) => (
                <CommentItem key={comment.id} comment={comment} isDark={isDark} />
              ))
            )}
          </ScrollView>

          <CommentInput
            value={newComment}
            onChangeText={setNewComment}
            onSend={handleSend}
            isDark={isDark}
          />
        </View>
      </View>
    </Modal>
  );
});

interface CommentItemProps {
  comment: Comment;
  isDark: boolean;
}

const CommentItem: React.FC<CommentItemProps> = memo(({ comment, isDark }) => (
  <View style={styles.commentRow}>
    {comment.avatar ? (
      <Image source={{ uri: comment.avatar }} style={styles.avatar} />
    ) : (
      <View style={[styles.avatar, styles.avatarPlaceholder]}>
        <Icon name="person" size={20} color={isDark ? colors.neutral[400] : colors.neutral[500]} />
      </View>
    )}
    <View style={styles.commentContent}>
      <View style={styles.commentHeader}>
        <Text style={[styles.userName, { color: isDark ? colors.dark.text : colors.light.text }]}>
          {comment.user}
        </Text>
        <Text style={[styles.time, { color: isDark ? colors.neutral[500] : colors.neutral[500] }]}>
          {comment.time}
        </Text>
      </View>
      <Text style={[styles.message, { color: isDark ? colors.dark.textSecondary : colors.light.textSecondary }]}>
        {comment.message}
      </Text>
    </View>
  </View>
));

interface CommentInputProps {
  value: string;
  onChangeText: (text: string) => void;
  onSend: () => void;
  isDark: boolean;
}

const CommentInput: React.FC<CommentInputProps> = ({ value, onChangeText, onSend, isDark }) => (
  <View style={[styles.inputContainer, { 
    backgroundColor: isDark ? colors.dark.surfaceElevated : colors.neutral[50],
    borderTopColor: isDark ? colors.dark.border : colors.light.border 
  }]}>
    <View style={[styles.inputWrapper, {
      backgroundColor: isDark ? colors.dark.surface : colors.neutral.white,
      borderColor: isDark ? colors.dark.border : colors.light.border
    }]}>
      <TextInput
        style={[styles.inputField, { color: isDark ? colors.dark.text : colors.light.text }]}
        value={value}
        onChangeText={onChangeText}
        placeholder="Add a comment..."
        placeholderTextColor={isDark ? colors.neutral[500] : colors.neutral[500]}
        multiline
        maxLength={500}
      />
      <TouchableOpacity
        onPress={onSend}
        disabled={!value.trim()}
        style={[styles.sendButton, !value.trim() && styles.sendButtonDisabled]}
        activeOpacity={0.7}
      >
        <Icon 
          name="send" 
          size={20} 
          color={value.trim() ? colors.accent.teal : (isDark ? colors.neutral[600] : colors.neutral[400])} 
        />
      </TouchableOpacity>
    </View>
  </View>
);

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    justifyContent: 'flex-end',
  },
  backdrop: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
  },
  content: {
    height: height * 0.7,
    borderTopLeftRadius: borderRadius['2xl'],
    borderTopRightRadius: borderRadius['2xl'],
    ...shadows.xl,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: spacing[4],
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.neutral[200],
  },
  title: {
    ...typography.styles.h5,
    fontWeight: '700',
  },
  closeButton: {
    padding: spacing[1],
  },
  commentsList: {
    flex: 1,
  },
  commentsListContent: {
    padding: spacing[4],
    paddingBottom: spacing[2],
  },
  commentRow: {
    flexDirection: 'row',
    marginBottom: spacing[4],
  },
  avatar: {
    width: 40,
    height: 40,
    borderRadius: borderRadius.full,
    marginRight: spacing[3],
  },
  avatarPlaceholder: {
    backgroundColor: colors.neutral[200],
    alignItems: 'center',
    justifyContent: 'center',
  },
  commentContent: {
    flex: 1,
  },
  commentHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: spacing[1],
    gap: spacing[2],
  },
  userName: {
    ...typography.styles.body,
    fontWeight: '700',
    fontSize: 14,
  },
  time: {
    ...typography.styles.caption,
    fontSize: 11,
  },
  message: {
    ...typography.styles.body,
    fontSize: 14,
    lineHeight: 20,
  },
  emptyContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: spacing[10],
  },
  emptyText: {
    ...typography.styles.h6,
    marginTop: spacing[3],
    fontWeight: '600',
  },
  emptySubtext: {
    ...typography.styles.bodySmall,
    marginTop: spacing[1],
  },
  inputContainer: {
    padding: spacing[4],
    borderTopWidth: StyleSheet.hairlineWidth,
    paddingBottom: spacing[6],
  },
  inputWrapper: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: borderRadius.xl,
    borderWidth: 1,
    paddingHorizontal: spacing[3],
    paddingVertical: spacing[2],
    gap: spacing[2],
  },
  inputField: {
    flex: 1,
    ...typography.styles.body,
    fontSize: 14,
    maxHeight: 100,
    paddingVertical: spacing[1],
  },
  sendButton: {
    padding: spacing[2],
  },
  sendButtonDisabled: {
    opacity: 0.5,
  },
});

