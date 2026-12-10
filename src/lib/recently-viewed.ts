import { createIdListStore } from "./id-list-store";

// Products this browser opened recently, newest first. Nothing is sent anywhere.
const store = createIdListStore("mir-dilihat-v1", 12);

export const recordProductView = store.add;
export const useRecentlyViewed = store.useIds;
