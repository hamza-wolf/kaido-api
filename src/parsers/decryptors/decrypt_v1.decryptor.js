import axios from "axios";
import CryptoJS from "crypto-js";
import { v1_base_url } from "../../utils/base_v1.js";

export async function decryptSources_v1(id, name, type) {
  try {
    //Thanks superbillgalaxy for the keys
    // Parallel request for source metadata and decryption key
    const [{ data: sourcesData }, { data: keyData }] = await Promise.all([
      axios.get(`https://${v1_base_url}/ajax/v2/episode/sources?id=${id}`),
      axios.get(
        "https://raw.githubusercontent.com/superbillgalaxy/megacloud-keys/refs/heads/main/api.json"
      ),
    ]);

    const ajaxLink = sourcesData?.link;
    if (!ajaxLink) throw new Error("Missing link in sourcesData");

    const match = /\/([^\/\?]+)\?/.exec(ajaxLink);
    const sourceId = match?.[1];
    if (!sourceId) throw new Error("Unable to extract sourceId from link");

    const urlObj = new URL(ajaxLink);
    const baseUrl = urlObj.origin;

    // Get encrypted source
    const { data: rawSourceData } = await axios.get(
      `${baseUrl}/embed-2/v2/e-1/getSources?id=${sourceId}`
    );
    const encrypted = rawSourceData?.sources;
    if (!encrypted) throw new Error("Encrypted source missing in response");

    let decryptedSources;
    if (typeof encrypted === "string") {
      let keyToUse = keyData.megacloud;
      if (baseUrl.includes("rapid-cloud") || baseUrl.includes("rabbitstream")) {
        keyToUse = keyData.rabbitstream;
      }
      const decrypted = CryptoJS.AES.decrypt(encrypted, keyToUse).toString(CryptoJS.enc.Utf8);
      if (!decrypted) {
        throw new Error(`Failed to decrypt source with key from ${baseUrl}`);
      }
      try {
        decryptedSources = JSON.parse(decrypted);
      } catch (e) {
        throw new Error("Decrypted data is not valid JSON");
      }
    } else {
      decryptedSources = encrypted;
    }

    // Build response
    return {
      id,
      type,
      link: {
        file: decryptedSources?.[0]?.file ?? "",
        type: "hls",
      },
      tracks: rawSourceData.tracks ?? [],
      intro: rawSourceData.intro ?? null,
      outro: rawSourceData.outro ?? null,
      server: name,
    };
  } catch (error) {
    console.error(`Error during decryptSources_v1(${id}):`, error.message);
    if (error.response) {
      console.error(`Failed URL:`, error.response.config.url);
      console.error(`Status code:`, error.response.status);
    }
    return null;
  }

}

