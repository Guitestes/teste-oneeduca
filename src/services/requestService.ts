import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';

export interface RequestData {
  user_id: string;
  request_type: string;
  subject: string;
  description?: string;
}

export const requestService = {
  // For students to create a new request
  async createRequest(requestData: RequestData) {
    const { data, error } = await supabase
      .from('administrative_requests')
      .insert([requestData])
      .select();

    if (error) {
      toast.error(`Failed to create request: ${error.message}`);
      throw error;
    }
    return data[0];
  },

  // For admins to get all requests
  async getAllRequests() {
    const { data, error } = await supabase
      .from('administrative_requests')
      .select('*, user:profiles!user_id(name, email)');

    if (error) {
      toast.error(`Failed to fetch requests: ${error.message}`);
      throw error;
    }
    return data;
  },

  // For a user to get their own requests
  async getRequestsForUser(userId: string) {
    const { data, error } = await supabase
      .from('administrative_requests')
      .select('*')
      .eq('user_id', userId);

    if (error) {
      toast.error(`Failed to fetch your requests: ${error.message}`);
      throw error;
    }
    return data;
  },

  // Get a single request by its ID, including comments
  async getRequestById(requestId: string) {
    const { data, error } = await supabase
      .from('administrative_requests')
      .select(`
        *,
        user:profiles!user_id(name, email),
        comments:request_comments(*, author:profiles!user_id(name))
      `)
      .eq('id', requestId)
      .single();

    if (error) {
      toast.error(`Failed to fetch request details: ${error.message}`);
      throw error;
    }
    return data;
  },

  // For admins to update a request (e.g., change status, assign)
  async updateRequest(requestId: string, updates: { status?: string; assigned_to?: string }) {
    const { data, error } = await supabase
      .from('administrative_requests')
      .update(updates)
      .eq('id', requestId)
      .select();

    if (error) {
      toast.error(`Failed to update request: ${error.message}`);
      throw error;
    }
    return data[0];
  },

  // For users or admins to add a comment
  async addComment(requestId: string, userId: string, comment: string) {
    const { data, error } = await supabase
      .from('request_comments')
      .insert([{ request_id: requestId, user_id: userId, comment: comment }])
      .select();

    if (error) {
      toast.error(`Failed to add comment: ${error.message}`);
      throw error;
    }
    return data[0];
  },

  // Execute a server-side action for a request
  async executeAction(requestId: string) {
    const { error } = await supabase.rpc('execute_request_action', {
      p_request_id: requestId,
    });

    if (error) {
      toast.error(`Failed to execute action for request: ${error.message}`);
      throw error;
    }
    toast.success("Ação automática executada com sucesso!");
  }
};
