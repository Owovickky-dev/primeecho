/**
 * Call Service
 * Handles call initiation, acceptance, and end via API
 * Backend: POST /call/initiate { targetUserId, offer }, POST /call/accept { callerId, answer }, POST /call/end { callId }
 */

import { API_CONFIG } from '../../config/api';
import { apiService } from '../api/ApiService';

export interface CallOffer {
  ice: string;
  rtmp?: string;
}

export interface CallAnswer {
  ice: string;
  rtmp?: string;
}

export interface InitiateCallRequest {
  targetUserId: string;
  offer: CallOffer;
  type?: 'video' | 'audio';
}

export interface AcceptCallRequest {
  callerId: string;
  answer: CallAnswer;
}

export interface CallResponse {
  ok?: boolean;
  callId?: string;
  answer?: CallAnswer;
}

/** Single call record from GET /call/history */
export interface CallHistoryItem {
  _id?: string;
  id?: string;
  callId?: string;
  callerId: string;
  calleeId?: string;
  /** @deprecated use callerId/calleeId */
  otherUserId?: string;
  type: 'audio' | 'video';
  status: 'answered' | 'missed' | 'rejected' | 'ended' | 'no-answer';
  duration?: number;
  createdAt: string;
}

class CallService {
  /**
   * Initiate a call to a user.
   * POST /call/initiate with body { targetUserId, offer, type? }
   * Backend emits call:incoming to targetUserId with { callerId, offer }.
   */
  async initiateCall(
    targetUserId: string,
    offer: CallOffer,
    type: 'video' | 'audio' = 'video'
  ): Promise<CallResponse> {
    const data = await apiService.post<CallResponse>(
      API_CONFIG.ENDPOINTS.CALL.INITIATE,
      {
        targetUserId,
        offer,
        type,
      } as InitiateCallRequest,
      { requireAuth: true }
    );
    return data || {};
  }

  /**
   * Accept an incoming call.
   * POST /call/accept with body { callerId, answer }
   * Backend emits call:accepted to callerId with { accepterId, answer }.
   */
  async acceptCall(callerId: string, answer: CallAnswer): Promise<void> {
    await apiService.post<void>(
      API_CONFIG.ENDPOINTS.CALL.ACCEPT,
      {
        callerId,
        answer,
      } as AcceptCallRequest,
      { requireAuth: true }
    );
  }

  /**
   * End a call.
   * POST /call/end with body { callId }
   * Backend emits call:ended to the other user.
   */
  async endCall(callId: string): Promise<void> {
    await apiService.post<void>(
      API_CONFIG.ENDPOINTS.CALL.END,
      { callId },
      { requireAuth: true }
    );
  }

  /**
   * Get call history for the current user.
   * GET /call/history
   * Returns list of calls (caller/callee, type, status, duration).
   */
  async getCallHistory(): Promise<CallHistoryItem[]> {
    const res = await apiService.get<CallHistoryItem[] | { calls: CallHistoryItem[] }>(
      API_CONFIG.ENDPOINTS.CALL.HISTORY,
      { requireAuth: true }
    );
    return Array.isArray(res) ? res : (res && (res as { calls: CallHistoryItem[] }).calls) || [];
  }
}

export const callService = new CallService();
