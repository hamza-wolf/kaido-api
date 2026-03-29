import { extractStreamingInfo } from "../extractors/streamInfo.extractor.js";
import { getCachedData, setCachedData } from "../helper/cache.helper.js";

const SHORT_STREAM_TTL = 180;
const LONG_STREAM_TTL = 21600;

const hasValidStreamingPayload = (streamingInfo) => {
  return Boolean(
    streamingInfo?.streamingLink?.link?.file &&
      Array.isArray(streamingInfo?.servers) &&
      streamingInfo.servers.length > 0
  );
};

const getStreamCacheTtl = (streamingInfo, type) => {
  if (!hasValidStreamingPayload(streamingInfo)) {
    return null;
  }

  const normalizedType = String(type || "").toLowerCase();

  if (normalizedType === "sub") {
    const tracks = streamingInfo.streamingLink?.tracks;
    return Array.isArray(tracks) && tracks.length > 0
      ? LONG_STREAM_TTL
      : SHORT_STREAM_TTL;
  }

  if (normalizedType === "dub") {
    return LONG_STREAM_TTL;
  }

  return null;
};

export const getStreamInfo = async (req) => {
  try {
    const input = req.query.id;
    const server = req.query.server;
    const type = req.query.type;
    const match = input.match(/ep=(\d+)/);
    if (!match) throw new Error("Invalid URL format");
    const finalId = match[1];
    const cacheKey = `stream_${finalId}_${String(server || "").toLowerCase()}_${String(type || "").toLowerCase()}`;

    const cachedResponse = await getCachedData(cacheKey);
    if (cachedResponse) {
      return cachedResponse;
    }

    const streamingInfo = await extractStreamingInfo(finalId, server, type);

    const ttl = getStreamCacheTtl(streamingInfo, type);
    if (ttl) {
      setCachedData(cacheKey, streamingInfo, ttl).catch((err) => {
        console.error("Failed to set stream cache:", err);
      });
    }

    return streamingInfo;
  } catch (e) {
    console.error(e);
    return e;
  }
};
