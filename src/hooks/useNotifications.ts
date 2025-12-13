import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";

interface NotificationPayload {
  to: string;
  recipientName: string;
  type: 
    | "commission_approved" 
    | "commission_paid" 
    | "payout_approved" 
    | "payout_rejected" 
    | "payout_completed"
    | "order_confirmed"
    | "kyc_approved"
    | "kyc_rejected"
    | "welcome";
  data?: Record<string, string | number>;
}

const emailTemplates: Record<string, { subject: string; getHtml: (name: string, data?: Record<string, string | number>) => string }> = {
  commission_approved: {
    subject: "🎉 Your Commission Has Been Approved!",
    getHtml: (name, data) => `
      <!DOCTYPE html>
      <html>
        <head>
          <style>
            body { font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif; line-height: 1.6; color: #333; margin: 0; padding: 0; background-color: #f5f5f5; }
            .container { max-width: 600px; margin: 0 auto; background: #ffffff; border-radius: 12px; overflow: hidden; box-shadow: 0 4px 6px rgba(0,0,0,0.1); }
            .header { background: linear-gradient(135deg, #4f46e5 0%, #7c3aed 100%); color: white; padding: 32px; text-align: center; }
            .header h1 { margin: 0; font-size: 24px; }
            .content { padding: 32px; }
            .highlight-box { background: #f0fdf4; border-left: 4px solid #22c55e; padding: 16px; margin: 20px 0; border-radius: 0 8px 8px 0; }
            .amount { font-size: 32px; font-weight: bold; color: #22c55e; }
            .footer { background: #f9fafb; padding: 24px; text-align: center; font-size: 14px; color: #6b7280; }
            .button { display: inline-block; background: #4f46e5; color: white; padding: 12px 24px; border-radius: 8px; text-decoration: none; margin-top: 16px; }
          </style>
        </head>
        <body>
          <div class="container">
            <div class="header">
              <h1>Commission Approved!</h1>
            </div>
            <div class="content">
              <p>Hi <strong>${name}</strong>,</p>
              <p>Great news! Your commission has been approved and is now available for payout.</p>
              <div class="highlight-box">
                <p style="margin: 0; color: #166534;">Commission Amount</p>
                <p class="amount">₹${data?.amount || 0}</p>
                <p style="margin: 0; font-size: 14px; color: #6b7280;">Order: ${data?.orderNumber || 'N/A'}</p>
              </div>
              <p>You can request a payout from your dashboard whenever you're ready.</p>
              <a href="${data?.dashboardUrl || '#'}" class="button">Go to Dashboard</a>
            </div>
            <div class="footer">
              <p>Technosters Partner Portal</p>
              <p>This is an automated message. Please do not reply to this email.</p>
            </div>
          </div>
        </body>
      </html>
    `,
  },
  commission_paid: {
    subject: "💰 Commission Paid Successfully!",
    getHtml: (name, data) => `
      <!DOCTYPE html>
      <html>
        <head>
          <style>
            body { font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif; line-height: 1.6; color: #333; margin: 0; padding: 0; background-color: #f5f5f5; }
            .container { max-width: 600px; margin: 0 auto; background: #ffffff; border-radius: 12px; overflow: hidden; }
            .header { background: linear-gradient(135deg, #059669 0%, #10b981 100%); color: white; padding: 32px; text-align: center; }
            .content { padding: 32px; }
            .highlight-box { background: #f0fdf4; border: 2px solid #22c55e; padding: 20px; margin: 20px 0; border-radius: 12px; text-align: center; }
            .amount { font-size: 36px; font-weight: bold; color: #059669; }
            .footer { background: #f9fafb; padding: 24px; text-align: center; font-size: 14px; color: #6b7280; }
          </style>
        </head>
        <body>
          <div class="container">
            <div class="header">
              <h1>🎊 Payment Successful!</h1>
            </div>
            <div class="content">
              <p>Hi <strong>${name}</strong>,</p>
              <p>Your commission payment has been processed successfully.</p>
              <div class="highlight-box">
                <p style="margin: 0;">Amount Credited</p>
                <p class="amount">₹${data?.amount || 0}</p>
              </div>
              <p>The amount should reflect in your bank account within 2-3 business days.</p>
            </div>
            <div class="footer">
              <p>Thank you for being a Technosters Partner!</p>
            </div>
          </div>
        </body>
      </html>
    `,
  },
  payout_approved: {
    subject: "✅ Payout Request Approved",
    getHtml: (name, data) => `
      <!DOCTYPE html>
      <html>
        <head>
          <style>
            body { font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif; line-height: 1.6; color: #333; margin: 0; padding: 0; }
            .container { max-width: 600px; margin: 0 auto; background: #ffffff; border-radius: 12px; overflow: hidden; }
            .header { background: #4f46e5; color: white; padding: 32px; text-align: center; }
            .content { padding: 32px; }
            .info-row { display: flex; justify-content: space-between; padding: 12px 0; border-bottom: 1px solid #e5e7eb; }
            .footer { background: #f9fafb; padding: 24px; text-align: center; font-size: 14px; color: #6b7280; }
          </style>
        </head>
        <body>
          <div class="container">
            <div class="header">
              <h1>Payout Approved!</h1>
            </div>
            <div class="content">
              <p>Hi <strong>${name}</strong>,</p>
              <p>Your payout request has been approved and is being processed.</p>
              <div style="background: #f9fafb; padding: 20px; border-radius: 8px; margin: 20px 0;">
                <p><strong>Amount:</strong> ₹${data?.amount || 0}</p>
                <p><strong>Payment Method:</strong> ${data?.paymentMethod || 'Bank Transfer'}</p>
                <p><strong>Expected Credit:</strong> 2-3 business days</p>
              </div>
            </div>
            <div class="footer">
              <p>Technosters Partner Portal</p>
            </div>
          </div>
        </body>
      </html>
    `,
  },
  payout_rejected: {
    subject: "❌ Payout Request Rejected",
    getHtml: (name, data) => `
      <!DOCTYPE html>
      <html>
        <head>
          <style>
            body { font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif; line-height: 1.6; color: #333; }
            .container { max-width: 600px; margin: 0 auto; background: #ffffff; border-radius: 12px; overflow: hidden; }
            .header { background: #dc2626; color: white; padding: 32px; text-align: center; }
            .content { padding: 32px; }
            .reason-box { background: #fef2f2; border-left: 4px solid #dc2626; padding: 16px; margin: 20px 0; }
            .footer { background: #f9fafb; padding: 24px; text-align: center; font-size: 14px; color: #6b7280; }
          </style>
        </head>
        <body>
          <div class="container">
            <div class="header">
              <h1>Payout Request Rejected</h1>
            </div>
            <div class="content">
              <p>Hi <strong>${name}</strong>,</p>
              <p>Unfortunately, your payout request for ₹${data?.amount || 0} has been rejected.</p>
              <div class="reason-box">
                <p style="margin: 0;"><strong>Reason:</strong></p>
                <p style="margin: 8px 0 0 0;">${data?.reason || 'No reason provided'}</p>
              </div>
              <p>Please contact support if you have any questions.</p>
            </div>
            <div class="footer">
              <p>Technosters Partner Portal</p>
            </div>
          </div>
        </body>
      </html>
    `,
  },
  payout_completed: {
    subject: "💸 Payout Completed - Money Transferred!",
    getHtml: (name, data) => `
      <!DOCTYPE html>
      <html>
        <head>
          <style>
            body { font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif; line-height: 1.6; color: #333; }
            .container { max-width: 600px; margin: 0 auto; background: #ffffff; border-radius: 12px; overflow: hidden; }
            .header { background: linear-gradient(135deg, #059669 0%, #10b981 100%); color: white; padding: 32px; text-align: center; }
            .content { padding: 32px; }
            .success-box { background: #f0fdf4; border: 2px solid #22c55e; padding: 24px; margin: 20px 0; border-radius: 12px; text-align: center; }
            .amount { font-size: 40px; font-weight: bold; color: #059669; margin: 10px 0; }
            .footer { background: #f9fafb; padding: 24px; text-align: center; font-size: 14px; color: #6b7280; }
          </style>
        </head>
        <body>
          <div class="container">
            <div class="header">
              <h1>🎉 Money Transferred!</h1>
            </div>
            <div class="content">
              <p>Hi <strong>${name}</strong>,</p>
              <p>Great news! Your payout has been successfully transferred to your bank account.</p>
              <div class="success-box">
                <p style="margin: 0; color: #166534;">Amount Transferred</p>
                <p class="amount">₹${data?.amount || 0}</p>
                <p style="margin: 0; font-size: 14px; color: #6b7280;">Transaction Ref: ${data?.transactionRef || 'N/A'}</p>
              </div>
              <p>Thank you for being an amazing partner!</p>
            </div>
            <div class="footer">
              <p>Keep up the great work! 🚀</p>
            </div>
          </div>
        </body>
      </html>
    `,
  },
  order_confirmed: {
    subject: "🛒 New Order Confirmed - Commission Earned!",
    getHtml: (name, data) => `
      <!DOCTYPE html>
      <html>
        <head>
          <style>
            body { font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif; line-height: 1.6; color: #333; }
            .container { max-width: 600px; margin: 0 auto; background: #ffffff; border-radius: 12px; overflow: hidden; }
            .header { background: linear-gradient(135deg, #4f46e5 0%, #7c3aed 100%); color: white; padding: 32px; text-align: center; }
            .content { padding: 32px; }
            .order-card { background: #f9fafb; padding: 20px; border-radius: 12px; margin: 20px 0; }
            .commission-box { background: #f0fdf4; padding: 16px; border-radius: 8px; margin-top: 16px; text-align: center; }
            .footer { background: #f9fafb; padding: 24px; text-align: center; font-size: 14px; color: #6b7280; }
          </style>
        </head>
        <body>
          <div class="container">
            <div class="header">
              <h1>New Sale! 🎯</h1>
            </div>
            <div class="content">
              <p>Hi <strong>${name}</strong>,</p>
              <p>Congratulations! A new order has been confirmed through your referral.</p>
              <div class="order-card">
                <p><strong>Order Number:</strong> ${data?.orderNumber || 'N/A'}</p>
                <p><strong>Customer:</strong> ${data?.customerName || 'N/A'}</p>
                <p><strong>Course:</strong> ${data?.courseName || 'N/A'}</p>
                <p><strong>Amount:</strong> ₹${data?.amount || 0}</p>
                <div class="commission-box">
                  <p style="margin: 0; color: #166534; font-size: 14px;">Your Commission</p>
                  <p style="margin: 8px 0 0 0; font-size: 28px; font-weight: bold; color: #22c55e;">₹${data?.commission || 0}</p>
                </div>
              </div>
              <p>Your commission will be available for payout after the hold period.</p>
            </div>
            <div class="footer">
              <p>Keep sharing and earning! 💪</p>
            </div>
          </div>
        </body>
      </html>
    `,
  },
  kyc_approved: {
    subject: "✅ KYC Verification Approved",
    getHtml: (name) => `
      <!DOCTYPE html>
      <html>
        <head>
          <style>
            body { font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif; line-height: 1.6; color: #333; }
            .container { max-width: 600px; margin: 0 auto; background: #ffffff; border-radius: 12px; overflow: hidden; }
            .header { background: #059669; color: white; padding: 32px; text-align: center; }
            .content { padding: 32px; }
            .success-icon { font-size: 64px; text-align: center; margin: 20px 0; }
            .footer { background: #f9fafb; padding: 24px; text-align: center; font-size: 14px; color: #6b7280; }
          </style>
        </head>
        <body>
          <div class="container">
            <div class="header">
              <h1>KYC Approved!</h1>
            </div>
            <div class="content">
              <div class="success-icon">✅</div>
              <p>Hi <strong>${name}</strong>,</p>
              <p>Your KYC verification has been successfully approved!</p>
              <p>You now have full access to all features including:</p>
              <ul>
                <li>Payout requests</li>
                <li>Bank account management</li>
                <li>Higher commission tiers</li>
              </ul>
              <p>Start selling and earning today!</p>
            </div>
            <div class="footer">
              <p>Technosters Partner Portal</p>
            </div>
          </div>
        </body>
      </html>
    `,
  },
  kyc_rejected: {
    subject: "❌ KYC Verification Rejected",
    getHtml: (name, data) => `
      <!DOCTYPE html>
      <html>
        <head>
          <style>
            body { font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif; line-height: 1.6; color: #333; }
            .container { max-width: 600px; margin: 0 auto; background: #ffffff; border-radius: 12px; overflow: hidden; }
            .header { background: #dc2626; color: white; padding: 32px; text-align: center; }
            .content { padding: 32px; }
            .reason-box { background: #fef2f2; border-left: 4px solid #dc2626; padding: 16px; margin: 20px 0; border-radius: 0 8px 8px 0; }
            .footer { background: #f9fafb; padding: 24px; text-align: center; font-size: 14px; color: #6b7280; }
            .button { display: inline-block; background: #4f46e5; color: white; padding: 12px 24px; border-radius: 8px; text-decoration: none; }
          </style>
        </head>
        <body>
          <div class="container">
            <div class="header">
              <h1>KYC Verification Rejected</h1>
            </div>
            <div class="content">
              <p>Hi <strong>${name}</strong>,</p>
              <p>Unfortunately, your KYC verification has been rejected.</p>
              <div class="reason-box">
                <p style="margin: 0;"><strong>Reason:</strong></p>
                <p style="margin: 8px 0 0 0;">${data?.reason || 'Document not clear or invalid'}</p>
              </div>
              <p>Please upload valid documents and submit again.</p>
              <a href="${data?.kycUrl || '#'}" class="button">Re-submit Documents</a>
            </div>
            <div class="footer">
              <p>Need help? Contact our support team.</p>
            </div>
          </div>
        </body>
      </html>
    `,
  },
  welcome: {
    subject: "🎉 Welcome to Technosters Partner Program!",
    getHtml: (name, data) => `
      <!DOCTYPE html>
      <html>
        <head>
          <style>
            body { font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif; line-height: 1.6; color: #333; margin: 0; padding: 0; }
            .container { max-width: 600px; margin: 0 auto; background: #ffffff; border-radius: 12px; overflow: hidden; }
            .header { background: linear-gradient(135deg, #4f46e5 0%, #7c3aed 100%); color: white; padding: 48px 32px; text-align: center; }
            .header h1 { margin: 0; font-size: 28px; }
            .content { padding: 32px; }
            .referral-box { background: linear-gradient(135deg, #f0f9ff 0%, #e0f2fe 100%); padding: 24px; border-radius: 12px; margin: 20px 0; text-align: center; }
            .referral-code { font-size: 32px; font-weight: bold; color: #0369a1; letter-spacing: 2px; margin: 12px 0; }
            .steps { background: #f9fafb; padding: 20px; border-radius: 8px; margin: 20px 0; }
            .step { display: flex; align-items: flex-start; margin-bottom: 16px; }
            .step-number { background: #4f46e5; color: white; width: 28px; height: 28px; border-radius: 50%; display: flex; align-items: center; justify-content: center; margin-right: 12px; font-weight: bold; }
            .footer { background: #f9fafb; padding: 24px; text-align: center; font-size: 14px; color: #6b7280; }
            .button { display: inline-block; background: #4f46e5; color: white; padding: 14px 28px; border-radius: 8px; text-decoration: none; font-weight: 600; }
          </style>
        </head>
        <body>
          <div class="container">
            <div class="header">
              <h1>Welcome to the Family! 🎊</h1>
              <p style="margin: 16px 0 0 0; opacity: 0.9;">Your journey as a Technosters Partner starts now</p>
            </div>
            <div class="content">
              <p>Hi <strong>${name}</strong>,</p>
              <p>Congratulations on joining the Technosters Partner Program! We're excited to have you on board.</p>
              
              <div class="referral-box">
                <p style="margin: 0; color: #0369a1;">Your Unique Referral Code</p>
                <p class="referral-code">${data?.referralCode || 'TNXXXXXX'}</p>
                <p style="margin: 0; font-size: 14px; color: #6b7280;">Share this code to earn commissions on every sale!</p>
              </div>

              <div class="steps">
                <h3 style="margin-top: 0;">Getting Started:</h3>
                <div class="step">
                  <span class="step-number">1</span>
                  <div>
                    <strong>Complete KYC</strong>
                    <p style="margin: 4px 0 0 0; color: #6b7280; font-size: 14px;">Upload your documents for verification</p>
                  </div>
                </div>
                <div class="step">
                  <span class="step-number">2</span>
                  <div>
                    <strong>Add Bank Account</strong>
                    <p style="margin: 4px 0 0 0; color: #6b7280; font-size: 14px;">Link your bank for receiving payouts</p>
                  </div>
                </div>
                <div class="step">
                  <span class="step-number">3</span>
                  <div>
                    <strong>Start Sharing</strong>
                    <p style="margin: 4px 0 0 0; color: #6b7280; font-size: 14px;">Use marketing materials and your referral link</p>
                  </div>
                </div>
              </div>

              <p style="text-align: center;">
                <a href="${data?.dashboardUrl || '#'}" class="button">Go to Dashboard</a>
              </p>
            </div>
            <div class="footer">
              <p>Questions? Our support team is here to help!</p>
              <p>© Technosters Partner Portal</p>
            </div>
          </div>
        </body>
      </html>
    `,
  },
};

export function useNotifications() {
  const { toast } = useToast();

  const sendNotification = async (payload: NotificationPayload): Promise<boolean> => {
    try {
      const template = emailTemplates[payload.type];
      if (!template) {
        console.error("Unknown notification type:", payload.type);
        return false;
      }

      const html = template.getHtml(payload.recipientName, payload.data);

      const { data, error } = await supabase.functions.invoke("send-email", {
        body: {
          to: payload.to,
          subject: template.subject,
          html,
        },
      });

      if (error) {
        console.error("Failed to send notification:", error);
        return false;
      }

      // Log the notification
      await supabase.from("notification_logs").insert({
        channel: "email",
        recipient_address: payload.to,
        subject: template.subject,
        body: html,
        status: "sent",
        sent_at: new Date().toISOString(),
      });

      console.log("Notification sent successfully:", data);
      return true;
    } catch (error) {
      console.error("Error sending notification:", error);
      return false;
    }
  };

  const notifyCommissionApproved = async (
    email: string,
    name: string,
    amount: number,
    orderNumber: string
  ) => {
    return sendNotification({
      to: email,
      recipientName: name,
      type: "commission_approved",
      data: { amount, orderNumber, dashboardUrl: window.location.origin },
    });
  };

  const notifyCommissionPaid = async (email: string, name: string, amount: number) => {
    return sendNotification({
      to: email,
      recipientName: name,
      type: "commission_paid",
      data: { amount },
    });
  };

  const notifyPayoutApproved = async (
    email: string,
    name: string,
    amount: number,
    paymentMethod: string
  ) => {
    return sendNotification({
      to: email,
      recipientName: name,
      type: "payout_approved",
      data: { amount, paymentMethod },
    });
  };

  const notifyPayoutRejected = async (
    email: string,
    name: string,
    amount: number,
    reason: string
  ) => {
    return sendNotification({
      to: email,
      recipientName: name,
      type: "payout_rejected",
      data: { amount, reason },
    });
  };

  const notifyPayoutCompleted = async (
    email: string,
    name: string,
    amount: number,
    transactionRef: string
  ) => {
    return sendNotification({
      to: email,
      recipientName: name,
      type: "payout_completed",
      data: { amount, transactionRef },
    });
  };

  const notifyOrderConfirmed = async (
    email: string,
    name: string,
    orderNumber: string,
    customerName: string,
    courseName: string,
    amount: number,
    commission: number
  ) => {
    return sendNotification({
      to: email,
      recipientName: name,
      type: "order_confirmed",
      data: { orderNumber, customerName, courseName, amount, commission },
    });
  };

  const notifyKYCApproved = async (email: string, name: string) => {
    return sendNotification({
      to: email,
      recipientName: name,
      type: "kyc_approved",
    });
  };

  const notifyKYCRejected = async (email: string, name: string, reason: string) => {
    return sendNotification({
      to: email,
      recipientName: name,
      type: "kyc_rejected",
      data: { reason, kycUrl: `${window.location.origin}/kyc` },
    });
  };

  const notifyWelcome = async (email: string, name: string, referralCode: string) => {
    return sendNotification({
      to: email,
      recipientName: name,
      type: "welcome",
      data: { referralCode, dashboardUrl: window.location.origin },
    });
  };

  return {
    sendNotification,
    notifyCommissionApproved,
    notifyCommissionPaid,
    notifyPayoutApproved,
    notifyPayoutRejected,
    notifyPayoutCompleted,
    notifyOrderConfirmed,
    notifyKYCApproved,
    notifyKYCRejected,
    notifyWelcome,
  };
}
