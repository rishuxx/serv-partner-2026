import { supabase } from './supabase';

export interface ChatMessage {
  id: string;
  bookingId: string;
  senderId: string;
  senderRole: 'CUSTOMER' | 'PARTNER' | 'SYSTEM';
  senderName: string;
  text: string;
  createdAt: string;
}

class PartnerChatService {
  /**
   * Fetch chat history for an assigned booking
   */
  async fetchMessages(bookingId: string, partnerId: string): Promise<ChatMessage[]> {
    try {
      const { data, error } = await supabase.rpc('get_booking_messages', {
        p_booking_id: bookingId,
        p_caller_id: partnerId,
      });

      if (error) {
        console.warn('[PartnerChatService] fetch error:', error.message);
        return [];
      }

      return Array.isArray(data) ? data : [];
    } catch (err) {
      console.warn('[PartnerChatService] fetch exception:', err);
      return [];
    }
  }

  /**
   * Send a chat message to customer
   */
  async sendMessage(
    bookingId: string,
    partnerId: string,
    partnerName: string,
    text: string,
    bookingNumber?: string
  ): Promise<{ success: boolean; message?: ChatMessage; error?: string }> {
    const cleanText = text.trim();
    if (!cleanText) return { success: false, error: 'Message cannot be empty' };

    try {
      const { data, error } = await supabase.rpc('send_booking_message', {
        p_booking_id: bookingId,
        p_sender_id: partnerId,
        p_sender_role: 'PARTNER',
        p_sender_name: partnerName,
        p_message: cleanText,
      });

      if (error || !data?.success) {
        return { success: false, error: error?.message || data?.error || 'Failed to send' };
      }

      const msg = data.message as ChatMessage;

      // Broadcast to room channels for instant delivery
      const targetChannels = [
        `order_${bookingId}_tracking`,
        ...(bookingNumber ? [`order_${bookingNumber}_tracking`] : []),
      ];

      targetChannels.forEach((chName) => {
        try {
          const ch = supabase.channel(chName);
          ch.send({
            type: 'broadcast',
            event: 'CHAT_MESSAGE',
            payload: msg,
          });
        } catch (e) {}
      });

      return { success: true, message: msg };
    } catch (err: any) {
      return { success: false, error: err.message };
    }
  }

  /**
   * Subscribe to real-time incoming messages in booking room
   */
  subscribeToMessages(
    bookingId: string,
    bookingNumber: string | undefined,
    onMessage: (msg: ChatMessage) => void
  ): () => void {
    const channelName = `order_${bookingId}_tracking`;
    const channel = supabase.channel(channelName, {
      config: { broadcast: { self: false } },
    });

    channel
      .on('broadcast', { event: 'CHAT_MESSAGE' }, (payload: any) => {
        if (payload?.payload?.text) {
          onMessage(payload.payload as ChatMessage);
        }
      })
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }
}

export const partnerChatService = new PartnerChatService();
