import axios from "axios";
import { v3_base_url } from "../utils/base_v3.js";

export async function extractSubtitle(id) {
  const resp = await axios.get(
    `https://${v3_base_url}/ajax/episode/sources/?id=${id}`
  );
  try {
    if (!resp.data.link) return { subtitles: [], intro: null, outro: null };
    
    const ajaxLink = resp.data.link;
    const match = /\/([^\/\?]+)\?/.exec(ajaxLink);
    const sourceId = match?.[1];
    if (!sourceId) return { subtitles: [], intro: null, outro: null };
    
    const urlObj = new URL(ajaxLink);
    const baseUrl = urlObj.origin;
    
    const source = await axios.get(
      `${baseUrl}/embed-2/v2/e-1/getSources?id=${sourceId}`
    );
    const subtitles = source.data?.tracks || [];
    const intro = source.data?.intro || null;
    const outro = source.data?.outro || null;
    return { subtitles, intro, outro };
  } catch(e) {
    return { subtitles: [], intro: null, outro: null };
  }
}
