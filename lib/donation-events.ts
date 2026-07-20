export const DONATION_EVENT = "new-donation" as const;

export type NewDonationEvent = {
  donationId: string;
  donorName: string;
  amount: number;
  message: string | null;
  currency: "EGP";
  donorAvatar: string | null;
  createdAt: string;
  isAnonymous: boolean;
  isTest?: boolean;
};

export function streamerChannelName(streamerId: string): string {
  return `private-streamer-${streamerId}`;
}
