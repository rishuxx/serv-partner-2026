import React, { useState, useEffect, useRef } from 'react';
import {
  StyleSheet,
  View,
  Text,
  Modal,
  TouchableOpacity,
  TextInput,
  FlatList,
  KeyboardAvoidingView,
  Platform,
  ActivityIndicator,
} from 'react-native';
import { X, Send, MessageSquare, Check, Shield } from 'lucide-react-native';
import { ServenticaTokens } from '../../theme/colors';
import { partnerChatService, ChatMessage } from '../../services/chat.service';

interface BookingChatModalProps {
  visible: boolean;
  bookingId: string;
  bookingNumber?: string;
  partnerId: string;
  partnerName: string;
  customerName?: string;
  onClose: () => void;
}

const QUICK_CHIPS = [
  'I have arrived at your building',
  'Please share your exact flat / door number',
  'Coming up to your doorstep now',
  'Slight delay due to traffic (~5 mins)',
];

export const BookingChatModal: React.FC<BookingChatModalProps> = ({
  visible,
  bookingId,
  bookingNumber,
  partnerId,
  partnerName,
  customerName = 'Customer',
  onClose,
}) => {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [inputText, setInputText] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [isSending, setIsSending] = useState(false);
  const flatListRef = useRef<FlatList>(null);

  // Load chat history & subscribe
  useEffect(() => {
    if (!visible || !bookingId || !partnerId) return;

    let isMounted = true;
    setIsLoading(true);

    partnerChatService.fetchMessages(bookingId, partnerId).then((initialMsgs) => {
      if (isMounted) {
        setMessages(initialMsgs);
        setIsLoading(false);
        setTimeout(() => flatListRef.current?.scrollToEnd({ animated: false }), 200);
      }
    });

    const unsub = partnerChatService.subscribeToMessages(bookingId, bookingNumber, (newMsg) => {
      if (isMounted) {
        setMessages((prev) => {
          if (prev.some((m) => m.id === newMsg.id)) return prev;
          return [...prev, newMsg];
        });
        setTimeout(() => flatListRef.current?.scrollToEnd({ animated: true }), 150);
      }
    });

    return () => {
      isMounted = false;
      unsub();
    };
  }, [visible, bookingId, partnerId, bookingNumber]);

  const handleSendMessage = async (textToSend?: string) => {
    const text = (textToSend || inputText).trim();
    if (!text || isSending) return;

    setIsSending(true);
    setInputText('');

    const res = await partnerChatService.sendMessage(
      bookingId,
      partnerId,
      partnerName,
      text,
      bookingNumber
    );

    setIsSending(false);

    if (res.success && res.message) {
      const sentMsg = res.message;
      setMessages((prev) => {
        if (prev.some((m) => m.id === sentMsg.id)) return prev;
        return [...prev, sentMsg];
      });
      setTimeout(() => flatListRef.current?.scrollToEnd({ animated: true }), 100);
    }
  };

  const renderMessageItem = ({ item }: { item: ChatMessage }) => {
    const isPartner = item.senderRole === 'PARTNER';
    const timeStr = new Date(item.createdAt).toLocaleTimeString([], {
      hour: '2-digit',
      minute: '2-digit',
    });

    return (
      <View
        style={[
          styles.messageRow,
          isPartner ? styles.messageRowRight : styles.messageRowLeft,
        ]}
      >
        <View
          style={[
            styles.bubble,
            isPartner ? styles.bubblePartner : styles.bubbleCustomer,
          ]}
        >
          <Text style={[styles.senderLabel, isPartner ? styles.senderLabelPartner : styles.senderLabelCustomer]}>
            {isPartner ? 'You (Specialist)' : item.senderName || customerName}
          </Text>
          <Text style={[styles.messageText, isPartner ? styles.messageTextPartner : styles.messageTextCustomer]}>
            {item.text}
          </Text>
          <View style={styles.timeRow}>
            <Text style={[styles.timeText, isPartner ? styles.timeTextPartner : styles.timeTextCustomer]}>
              {timeStr}
            </Text>
            {isPartner && <Check size={12} color="rgba(255,255,255,0.7)" style={{ marginLeft: 3 }} />}
          </View>
        </View>
      </View>
    );
  };

  return (
    <Modal visible={visible} animationType="slide" onRequestClose={onClose}>
      <KeyboardAvoidingView
        style={styles.container}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        {/* HEADER */}
        <View style={styles.header}>
          <View style={styles.headerLeft}>
            <View style={styles.headerIconCircle}>
              <MessageSquare size={18} color="#0D8320" />
            </View>
            <View>
              <Text style={styles.headerTitle}>Chat with {customerName}</Text>
              <View style={styles.secureBadge}>
                <Shield size={10} color="#0D8320" />
                <Text style={styles.secureText}>Official Booking Room #{bookingNumber || ''}</Text>
              </View>
            </View>
          </View>

          <TouchableOpacity style={styles.closeBtn} onPress={onClose} activeOpacity={0.7}>
            <X size={20} color="#64748B" />
          </TouchableOpacity>
        </View>

        {/* MESSAGES LIST */}
        {isLoading ? (
          <View style={styles.loadingContainer}>
            <ActivityIndicator size="small" color="#0D8320" />
            <Text style={styles.loadingText}>Connecting to room...</Text>
          </View>
        ) : (
          <FlatList
            ref={flatListRef}
            data={messages}
            keyExtractor={(item) => item.id}
            renderItem={renderMessageItem}
            contentContainerStyle={styles.messagesContent}
            ListEmptyComponent={
              <View style={styles.emptyContainer}>
                <Text style={styles.emptyTitle}>Direct Channel Active</Text>
                <Text style={styles.emptySub}>
                  Send updates or ask {customerName} for exact instructions here.
                </Text>
              </View>
            }
          />
        )}

        {/* QUICK REPLY CHIPS */}
        <View style={styles.chipsContainer}>
          <FlatList
            horizontal
            showsHorizontalScrollIndicator={false}
            data={QUICK_CHIPS}
            keyExtractor={(item) => item}
            contentContainerStyle={styles.chipsContent}
            renderItem={({ item }) => (
              <TouchableOpacity
                style={styles.chip}
                onPress={() => handleSendMessage(item)}
                activeOpacity={0.75}
              >
                <Text style={styles.chipText}>{item}</Text>
              </TouchableOpacity>
            )}
          />
        </View>

        {/* INPUT BAR */}
        <View style={styles.inputBar}>
          <TextInput
            style={styles.textInput}
            placeholder={`Message ${customerName}...`}
            placeholderTextColor="#94A3B8"
            value={inputText}
            onChangeText={setInputText}
            multiline
            maxLength={500}
          />
          <TouchableOpacity
            style={[styles.sendBtn, (!inputText.trim() || isSending) && styles.sendBtnDisabled]}
            onPress={() => handleSendMessage()}
            disabled={!inputText.trim() || isSending}
            activeOpacity={0.8}
          >
            {isSending ? (
              <ActivityIndicator size="small" color="#FFFFFF" />
            ) : (
              <Send size={18} color="#FFFFFF" />
            )}
          </TouchableOpacity>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F8FAFC',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingTop: Platform.OS === 'ios' ? 56 : 20,
    paddingBottom: 14,
    backgroundColor: '#FFFFFF',
    borderBottomWidth: 1,
    borderBottomColor: '#E2E8F0',
  },
  headerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    flex: 1,
  },
  headerIconCircle: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: '#DCFCE7',
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: '#0F172A',
  },
  secureBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    marginTop: 2,
  },
  secureText: {
    fontSize: 11,
    color: '#0D8320',
    fontWeight: '600',
  },
  closeBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: '#F1F5F9',
    alignItems: 'center',
    justifyContent: 'center',
  },
  loadingContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  loadingText: {
    fontSize: 13,
    color: '#64748B',
  },
  messagesContent: {
    padding: 16,
    paddingBottom: 24,
  },
  emptyContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 40,
    paddingHorizontal: 20,
  },
  emptyTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: '#334155',
    marginBottom: 4,
  },
  emptySub: {
    fontSize: 12,
    color: '#64748B',
    textAlign: 'center',
    lineHeight: 18,
  },
  messageRow: {
    flexDirection: 'row',
    marginBottom: 12,
    width: '100%',
  },
  messageRowRight: {
    justifyContent: 'flex-end',
  },
  messageRowLeft: {
    justifyContent: 'flex-start',
  },
  bubble: {
    maxWidth: '82%',
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 18,
  },
  bubblePartner: {
    backgroundColor: '#0D8320',
    borderBottomRightRadius: 4,
  },
  bubbleCustomer: {
    backgroundColor: '#FFFFFF',
    borderBottomLeftRadius: 4,
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  senderLabel: {
    fontSize: 11,
    fontWeight: '600',
    marginBottom: 3,
  },
  senderLabelPartner: {
    color: 'rgba(255,255,255,0.8)',
  },
  senderLabelCustomer: {
    color: '#64748B',
  },
  messageText: {
    fontSize: 14,
    lineHeight: 20,
  },
  messageTextPartner: {
    color: '#FFFFFF',
  },
  messageTextCustomer: {
    color: '#0F172A',
  },
  timeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'flex-end',
    marginTop: 4,
  },
  timeText: {
    fontSize: 10,
  },
  timeTextPartner: {
    color: 'rgba(255,255,255,0.7)',
  },
  timeTextCustomer: {
    color: '#94A3B8',
  },
  chipsContainer: {
    backgroundColor: '#FFFFFF',
    borderTopWidth: 1,
    borderTopColor: '#F1F5F9',
    paddingVertical: 8,
  },
  chipsContent: {
    paddingHorizontal: 12,
    gap: 8,
  },
  chip: {
    backgroundColor: '#F1F5F9',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  chipText: {
    fontSize: 12,
    color: '#334155',
    fontWeight: '500',
  },
  inputBar: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 10,
    backgroundColor: '#FFFFFF',
    borderTopWidth: 1,
    borderTopColor: '#E2E8F0',
    gap: 8,
    paddingBottom: Platform.OS === 'ios' ? 24 : 10,
  },
  textInput: {
    flex: 1,
    backgroundColor: '#F8FAFC',
    borderRadius: 20,
    paddingHorizontal: 16,
    paddingVertical: 8,
    fontSize: 14,
    color: '#0F172A',
    maxHeight: 90,
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  sendBtn: {
    width: 42,
    height: 42,
    borderRadius: 21,
    backgroundColor: '#0D8320',
    alignItems: 'center',
    justifyContent: 'center',
  },
  sendBtnDisabled: {
    backgroundColor: '#94A3B8',
  },
});
