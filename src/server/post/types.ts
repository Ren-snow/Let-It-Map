import type { Tag } from "@/server/tag/types";

export type PostDetail = {
  id: string;
  title: string;
  description: string;
  createdAt: Date;
  updatedAt: Date;
  user: {
    id: string;
    name: string | null;
    image: string | null;
  };
  location: {
    id: string;
    placeId: string;
    name: string;
    address: string;
    latitude: number;
    longitude: number;
  };
  tags: Tag[];
  likeCount: number;
  /** Whether the person looking has liked it. False for anyone signed out. */
  isLiked: boolean;
};

export type PostWithDetails = {
  id: string;
  title: string;
  description: string;
  createdAt: Date;
  updatedAt: Date;
  user: {
    id: string;
    name: string | null;
    image: string | null;
  };
  location: {
    name: string;
    address: string;
  };
  tags: Tag[];
  likeCount: number;
  /** Whether the person looking has liked it. False for anyone signed out. */
  isLiked: boolean;
};
