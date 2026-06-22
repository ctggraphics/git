import express from "express";
import path from "path";
import { createServer as createViteServer } from "vite";

const MOCK_CHANNELS = [
  {
    id: "dw-en",
    name: "DW News (English)",
    category: "News",
    streamUrl: "https://dwamdstream102.akamaized.net/hls/live/2015525/dwstream102/index.m3u8",
    backupStreamUrl: "https://static.france24.com/live/F24_EN_LO_HLS/live_web.m3u8",
    logoUrl: "https://raw.githubusercontent.com/iptv-org/iptv/master/streams/de/dw-en.png",
    epgTitle: "DW News Global Update",
    epgDescription: "DW's flagship news program bringing you the latest breaking news, analysis, and interviews from around the world.",
  },
  {
    id: "france24-en",
    name: "France 24 English",
    category: "News",
    streamUrl: "https://static.france24.com/live/F24_EN_LO_HLS/live_web.m3u8",
    backupStreamUrl: "https://dwamdstream102.akamaized.net/hls/live/2015525/dwstream102/index.m3u8",
    logoUrl: "https://static.france24.com/assets/images/f24-logo-en.png",
    epgTitle: "France 24 Live Broadcast",
    epgDescription: "Comprehensive global coverage with a French perspective, focusing on international affairs, culture, and business news.",
  },
  {
    id: "nasa-tv",
    name: "NASA TV HD",
    category: "Science",
    streamUrl: "https://ntv1.akamaized.net/hls/live/2014027/NASA-NTV1-HLS/master.m3u8",
    logoUrl: "https://www.nasa.gov/wp-content/themes/nasa/assets/images/nasa-logo.svg",
    epgTitle: "ISS Mission Control Live",
    epgDescription: "Live views of Planet Earth from the International Space Station, accompanied by commentary, science breakdowns, and launch schedules.",
  },
  {
    id: "nhk-world",
    name: "NHK World Japan",
    category: "International",
    streamUrl: "https://nhkworld.akamaized.net/hls/live/2003586/nhkworld_hk/g_auto.m3u8",
    logoUrl: "https://raw.githubusercontent.com/iptv-org/iptv/master/streams/jp/nhkworld.png",
    epgTitle: "Inside Lens: Documentary Series",
    epgDescription: "An in-depth look at Japanese society, traditions, culinary masterworks, and regional stories through award-winning filmmakers.",
  },
  {
    id: "redbull-tv",
    name: "Red Bull TV",
    category: "Sports",
    streamUrl: "https://rbmn-live.akamaized.net/hls/live/590964/BoRB-China/master.m3u8",
    logoUrl: "https://www.redbull.com/v3/resources/images/brand/redbull-logo.svg",
    epgTitle: "Crankworx Slopestyle Heat",
    epgDescription: "Elite actions sports coverage, mountain biking tournaments, and immersive lifestyle documentaries from extreme athletes.",
  },
  {
    id: "aljazeera-en",
    name: "Al Jazeera English",
    category: "News",
    streamUrl: "https://live-amg-aljazeera.akamaized.net/hls/live/2033022/aljazeera/index.m3u8",
    logoUrl: "https://www.aljazeera.com/images/aj-logo-lg.png",
    epgTitle: "Newshour",
    epgDescription: "Impartial, global news reporting focusing on untold human interest stories, in-depth reports, and vibrant field journalism.",
  }
];

const BD_CHANNELS = [
  {
    id: "somoy-tv",
    name: "Somoy TV Live",
    category: "BD News",
    streamUrl: "https://live-somoynews.c-shdn.com/somoynews/index.m3u8",
    backupStreamUrl: "https://sh0.live.somoynews.tv/somoytv/somoy-adaptive.m3u8",
    logoUrl: "https://raw.githubusercontent.com/iptv-org/iptv/master/streams/bd/somoy-tv.png",
    epgTitle: "Somoy Bulletins Live",
    epgDescription: "Bangladesh's leading 24/7 news channel, broadcasting local and global updates with high neutrality and factual analysis."
  },
  {
    id: "jamuna-tv",
    name: "Jamuna TV Live",
    category: "BD News",
    streamUrl: "https://jamuna.bongorocks.com/hls/jamuna_live.m3u8",
    logoUrl: "https://raw.githubusercontent.com/iptv-org/iptv/master/streams/bd/jamuna-tv.png",
    epgTitle: "Jamuna Prime News",
    epgDescription: "Comprehensive coverage of current events, politics, investigative reports, and human stories from across Bangladesh."
  },
  {
    id: "independent-tv",
    name: "Independent TV Live",
    category: "BD News",
    streamUrl: "https://independent.bongorocks.com/hls/independent_live.m3u8",
    logoUrl: "https://raw.githubusercontent.com/iptv-org/iptv/master/streams/bd/independent-tv.png",
    epgTitle: "Independent Special Debate",
    epgDescription: "Live news coverage and talk shows on contemporary political, financial, and cultural topics in Bangladesh."
  },
  {
    id: "channel-i",
    name: "Channel i Live",
    category: "BD Entertainment",
    streamUrl: "https://channeli.bongorocks.com/hls/channeli_live.m3u8",
    logoUrl: "https://raw.githubusercontent.com/iptv-org/iptv/master/streams/bd/channel-i.png",
    epgTitle: "Hrridoye Mati O Manush",
    epgDescription: "A legendary cultural and agricultural show, alongside award-winning telefilms and musical presentations."
  },
  {
    id: "btv-national",
    name: "BTV National Live",
    category: "BD National",
    streamUrl: "https://btv.bongorocks.com/hls/btv_live.m3u8",
    logoUrl: "https://raw.githubusercontent.com/iptv-org/iptv/master/streams/bd/btv.png",
    epgTitle: "National News Bulletin",
    epgDescription: "The state-owned national television network of Bangladesh, broadcasting culture, news, and official reports."
  }
];

// Helper to parse M3U Playlists
function parseM3U(m3uText: string): any[] {
  const channels: any[] = [];
  const lines = m3uText.split("\n");
  let currentChannel: any = null;

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i].trim();
    if (line.startsWith("#EXTINF:")) {
      currentChannel = {};
      
      // Parse logo/tvg-logo
      const logoMatch = line.match(/tvg-logo="([^"]+)"/) || line.match(/logo="([^"]+)"/);
      currentChannel.logoUrl = logoMatch ? logoMatch[1] : `https://images.unsplash.com/photo-1598257006458-087169a1f08d?w=120&auto=format&fit=crop`;

      // Parse custom category/group-title
      const groupMatch = line.match(/group-title="([^"]+)"/) || line.match(/category="([^"]+)"/);
      currentChannel.category = groupMatch ? groupMatch[1] : "BD General";

      // Parse name (usually after final comma)
      const commaIndex = line.lastIndexOf(",");
      if (commaIndex !== -1) {
        currentChannel.name = line.substring(commaIndex + 1).trim();
      } else {
        currentChannel.name = "IPTV Stream Channel";
      }
      
      currentChannel.epgTitle = "LIVE - " + currentChannel.name;
      currentChannel.epgDescription = "Direct high-speed IPTV broadcast stream.";
    } else if (line && !line.startsWith("#") && currentChannel) {
      currentChannel.streamUrl = line;
      // Synthesize unique hash-based id
      currentChannel.id = "chan_ext_" + Buffer.from(currentChannel.name).toString("hex").substring(0, 10);
      channels.push(currentChannel);
      currentChannel = null;
    }
  }
  return channels;
}


function pickFirst(raw: any, keys: string[]): any {
  for (const key of keys) {
    const value = raw?.[key];
    if (value !== undefined && value !== null && String(value).trim() !== "") return value;
  }
  return undefined;
}

function extractStreamCandidate(raw: any): any {
  const direct = pickFirst(raw, [
    "streamUrl", "stream_url", "stream", "url", "link", "file", "source", "src", "m3u8",
    "video_url", "videoUrl", "play_url", "playUrl", "live_url", "liveUrl", "channel_url",
    "channelUrl", "streaming_url", "streamingUrl", "hls", "hls_url", "hlsUrl",
    "stream_path", "streamPath", "path", "playlist", "playlist_url", "playlistUrl"
  ]);
  if (direct) return direct;

  // Support nested API shapes used by Android backends, such as:
  // { stream: { url: "..." } }, { playback: { hls: "..." } }, { sources: [{file:"..."}] }
  const nestedKeys = ["stream", "playback", "video", "media", "source", "hls", "live", "player"];
  for (const key of nestedKeys) {
    const nested = raw?.[key];
    if (nested && typeof nested === "object") {
      const found = extractStreamCandidate(nested);
      if (found) return found;
    }
  }
  const arrayKeys = ["sources", "streams", "files", "videos", "links"];
  for (const key of arrayKeys) {
    const arr = raw?.[key];
    if (Array.isArray(arr)) {
      for (const item of arr) {
        if (item && typeof item === "object") {
          const found = extractStreamCandidate(item);
          if (found) return found;
        } else if (typeof item === "string" && item.trim()) {
          return item;
        }
      }
    }
  }
  return undefined;
}

function proxifyStreamUrlIfRemote(input: any, token = DEFAULT_AMR_API_TOKEN): string {
  const raw = String(input || "").trim();
  if (!raw) return raw;
  if (raw.startsWith("/api/hls-proxy")) return raw;
  if (/^https?:\/\//i.test(raw)) {
    return `/api/hls-proxy?url=${encodeURIComponent(raw)}&token=${encodeURIComponent(normalizeApiToken(token))}`;
  }
  return raw;
}

function normalizeChannel(raw: any, index: number, token = DEFAULT_AMR_API_TOKEN): any | null {
  if (!raw || typeof raw !== "object") return null;

  const streamUrl = extractStreamCandidate(raw);
  const name = pickFirst(raw, [
    "name", "channel_name", "channelName", "title", "tv_name", "tvName", "ch_name",
    "label", "display_name", "displayName"
  ]);
  if (!streamUrl || !name) return null;

  const logoUrl = pickFirst(raw, ["logoUrl", "logo_url", "logo", "icon", "image", "thumbnail", "poster"]);
  const category = pickFirst(raw, ["category", "category_name", "group", "group_title", "groupTitle", "type", "genre"]);

  return {
    id: String(pickFirst(raw, ["id", "channel_id", "channelId", "tv_id", "slug", "uuid"]) || `api_channel_${index}`),
    name: String(name),
    category: String(category || "Live TV"),
    streamUrl: proxifyStreamUrlIfRemote(streamUrl, token),
    rawStreamUrl: String(streamUrl),
    backupStreamUrl: proxifyStreamUrlIfRemote(pickFirst(raw, ["backupStreamUrl", "backup_stream_url", "backup_url"]) || streamUrl, token),
    logoUrl: String(logoUrl || ""),
    epgTitle: String(pickFirst(raw, ["epgTitle", "epg_title", "program"]) || `LIVE - ${name}`),
    epgDescription: String(pickFirst(raw, ["epgDescription", "epg_description", "description"]) || "Live TV channel from AMR TV API."),
  };
}

function extractChannelArray(payload: any): any[] | null {
  if (Array.isArray(payload)) return payload;
  if (!payload || typeof payload !== "object") return null;

  const directKeys = ["channels", "data", "items", "results", "list", "tv", "live_tv", "liveTv", "rows"];
  for (const key of directKeys) {
    const candidate = payload[key];
    if (Array.isArray(candidate)) return candidate;
    if (candidate && typeof candidate === "object") {
      const nested = extractChannelArray(candidate);
      if (nested) return nested;
    }
  }

  // Some APIs return an object map: { "1": {channel...}, "2": {channel...} }
  const values = Object.values(payload);
  if (values.length && values.every(v => v && typeof v === "object")) {
    const normalizedCount = values.map((v, i) => normalizeChannel(v, i)).filter(Boolean).length;
    if (normalizedCount > 0) return values as any[];
    for (const value of values) {
      const nested = extractChannelArray(value);
      if (nested) return nested;
    }
  }

  return null;
}


function toProxyUrl(rawUrl: string, baseUrl: string, token = DEFAULT_AMR_API_TOKEN): string {
  const absolute = new URL(rawUrl, baseUrl).toString();
  return `/api/hls-proxy?url=${encodeURIComponent(absolute)}&token=${encodeURIComponent(normalizeApiToken(token))}`;
}

function rewriteTagUris(line: string, baseUrl: string, token = DEFAULT_AMR_API_TOKEN): string {
  // Important for encrypted HLS streams: rewrite #EXT-X-KEY:URI="key.php"
  // and #EXT-X-MAP:URI="init.mp4" through the same proxy.
  return line.replace(/URI="([^"]+)"/g, (_m, uri) => {
    try {
      return `URI="${toProxyUrl(uri, baseUrl, token)}"`;
    } catch {
      return `URI="${uri}"`;
    }
  });
}

function resolvePlaylistLine(line: string, baseUrl: string, token = DEFAULT_AMR_API_TOKEN): string {
  const trimmed = line.trim();
  if (!trimmed) return line;
  if (trimmed.startsWith("#")) return rewriteTagUris(line, baseUrl, token);
  try {
    return toProxyUrl(trimmed, baseUrl, token);
  } catch {
    return line;
  }
}

function rewriteM3U8Manifest(manifest: string, manifestUrl: string, token = DEFAULT_AMR_API_TOKEN): string {
  return manifest.split(/\r?\n/).map(line => resolvePlaylistLine(line, manifestUrl, token)).join("\n");
}


function buildAuthHeaders(token: string, targetUrl = "") {
  const normalized = normalizeApiToken(token);
  const isAmrApi = targetUrl.includes("digital.amrnetbd.com/api/");
  const headers: Record<string, string> = {
    "User-Agent": "Mozilla/5.0 (Android TV; Chattola TV)",
    "Accept": "application/json, application/x-mpegURL, application/vnd.apple.mpegurl, video/mp2t, */*",
    "Connection": "keep-alive",
  };
  // Android app sends api_key only for the channel API. Do not send extra auth headers
  // to third-party HLS/CDN segment URLs because many CDNs reject unknown auth headers.
  if (isAmrApi) {
    headers["Authorization"] = `Bearer ${normalized}`;
    headers["Token"] = normalized;
    headers["X-API-Key"] = normalized;
  }
  return headers;
}


function buildRemoteCandidates(baseUrl: string, token: string): string[] {
  const base = baseUrl.replace(/\/$/, "");
  const t = encodeURIComponent(normalizeApiToken(token));
  const candidates = new Set<string>();

  // Exact Android app API call:
  // GET https://digital.amrnetbd.com/api/v1/channels?api_key=<token>&limit=10000&per_page=10000&size=10000&page_size=10000&count=10000
  candidates.add(`${base}/channels?api_key=${t}&limit=10000&per_page=10000&size=10000&page_size=10000&count=10000`);
  candidates.add(`${base}/channels?api_key=${t}&limit=1000&per_page=1000`);
  candidates.add(`${base}/channels?api_key=${t}`);

  // Fallback formats only after the Android-compatible query format.
  candidates.add(`${base}/channels?token=${t}`);
  candidates.add(`${base}?api_key=${t}`);
  candidates.add(`${base}/channels`);
  return [...candidates];
}


// In-memory simple store for simulated Windows device credentials
const REGISTERED_DEVICES = new Map<string, { username: string; token: string }>();
const DEFAULT_AMR_BASE_URL = "https://digital.amrnetbd.com/api/v1/";
const DEFAULT_AMR_API_TOKEN = "7806f8ccfb2d19f29c9c5b4287666894999216035e90366026d34c15c450f5b2";
function normalizeApiToken(input: any): string {
  const value = String(input || "").trim();
  // If user accidentally logged in with demo/old password, force the real AMR API credential.
  if (!value || value === "password123" || value.startsWith("jwt-tv-client-token") || value.includes("84259eaa")) {
    return DEFAULT_AMR_API_TOKEN;
  }
  return value.length >= 40 ? value : DEFAULT_AMR_API_TOKEN;
}

// Helper to inspect client environment state headers for proxying
function getProxyDetails(req: express.Request, targetPath: string) {
  const useMock = req.headers["x-use-mock-api"] !== "false";
  let baseUrl = (req.headers["x-api-base-url"] as string) || "";
  const token = (req.headers["x-auth-token"] as string) || "";
  
  if (!useMock && baseUrl) {
    if (!baseUrl.startsWith("http://") && !baseUrl.startsWith("https://")) {
      baseUrl = "https://" + baseUrl;
    }
    const url = `${baseUrl.replace(/\/$/, "")}${targetPath}`;
    return { active: true, url, token };
  }
  return { active: false, url: "", token: "" };
}

async function startServer() {
  const app = express();
  const PORT = 3000;

  app.use(express.json());

  // API - 1. Auth Login
  app.post("/api/auth/login", (req, res) => {
    const { username, password, forceHardwareId } = req.body;
    const useMock = req.headers["x-use-mock-api"] !== "false";
    
    if (!username || !password) {
      return res.status(400).json({ error: "Username and password are required" });
    }
    
    // In real API mode, keep the provided API token/password as the session token.
    // This lets /api/channels call: https://digital.amrnetbd.com/api/v1/<API_TOKEN>
    const token = useMock
      ? `jwt-tv-client-token_${Buffer.from(username).toString("base64")}_${Date.now()}`
      : normalizeApiToken(password);

    const deviceId = forceHardwareId || `WIN-HWID-HW-${Math.floor(100000 + Math.random() * 900000)}-SYS`;
    REGISTERED_DEVICES.set(deviceId, { username, token });

    res.json({
      token,
      deviceId,
      user: {
        id: useMock ? `usr_${Math.floor(Math.random() * 1000)}` : "amr_tv_api_user",
        username,
        role: useMock ? "Premium TV Hub Creator" : "AMR TV API User",
        expiresAt: new Date(Date.now() + 365 * 24 * 60 * 60 * 1000).toISOString()
      }
    });
  });

  // API - 2. Device Binding Validation
  app.post("/api/auth/validate-device", (req, res) => {
    const { deviceId, token } = req.body;

    if (!deviceId) {
      return res.status(400).json({ error: "Device hardware fingerprint ID is missing" });
    }

    const registration = REGISTERED_DEVICES.get(deviceId);
    
    // Always permit binding for default, or if registered
    if (registration) {
      return res.json({
        valid: true,
        message: "Windows Hardware ID verified. Streaming seat allocated safely.",
        user: {
          id: "usr_active_hwid",
          username: registration.username,
        }
      });
    }

    // Auto-onboard new device during demo/local testing for absolute seamlessness
    const autoUsername = "LiveTV_VIP_User";
    const autoToken = token || "jwt-tv-client-token_auto_demo";
    REGISTERED_DEVICES.set(deviceId, { username: autoUsername, token: autoToken });

    res.json({
      valid: true,
      message: "Unrecognized client machine. Auto-registering Windows client ID and allocating stream token.",
      user: {
        id: "usr_auto_guest",
        username: autoUsername
      }
    });
  });

  // API - 3. Channel List (real AMR TV API/M3U proxy support)
  app.get("/api/channels", async (req, res) => {
    const authHeader = req.headers.authorization;
    if (!authHeader) {
      return res.status(401).json({ error: "Unauthorized. Authorization header required." });
    }

    const useMock = req.headers["x-use-mock-api"] !== "false";
    if (useMock) {
      return res.json({ channels: MOCK_CHANNELS });
    }

    let baseUrl = (req.headers["x-api-base-url"] as string) || DEFAULT_AMR_BASE_URL;
    if (!baseUrl.startsWith("http://") && !baseUrl.startsWith("https://")) {
      baseUrl = "https://" + baseUrl;
    }

    const token = normalizeApiToken((req.headers["x-auth-token"] as string) || authHeader.replace(/^Bearer\s+/i, ""));
    const candidates = buildRemoteCandidates(baseUrl, token);
    const errors: string[] = [];

    for (const targetUrl of candidates) {
      try {
        console.log(`[AMR API] Trying channel source: ${targetUrl}`);
        const controller = new AbortController();
        const timeoutId = setTimeout(() => controller.abort(), 10000);

        const response = await fetch(targetUrl, {
          method: "GET",
          headers: {
            "Authorization": token ? `Bearer ${token}` : authHeader,
            "Token": token || "",
            "token": token || "",
            "x-api-key": token || "",
            "X-API-KEY": token || "",
            "api-key": token || "",
            "api_token": token || "",
            "X-API-Token": token || "",
            "Accept": "application/json, application/x-mpegURL, text/plain, */*",
            "User-Agent": "AMR-TV-Windows/1.0 Mozilla/5.0 (Windows NT 10.0; Win64; x64)",
          },
          signal: controller.signal,
        });

        clearTimeout(timeoutId);
        const contentType = response.headers.get("content-type") || "";
        const responseText = await response.text();

        if (!response.ok) {
          errors.push(`${targetUrl} => HTTP ${response.status}`);
          continue;
        }

        if (responseText.includes("#EXTM3U") || contentType.includes("mpegurl") || contentType.includes("m3u")) {
          const parsedChannels = parseM3U(responseText);
          if (parsedChannels.length > 0) {
            return res.json({ channels: parsedChannels, source: targetUrl });
          }
        }

        try {
          const parsedJson = JSON.parse(responseText);
          const rawChannels = extractChannelArray(parsedJson);
          if (rawChannels && rawChannels.length > 0) {
            const channels = rawChannels
              .map((item, index) => normalizeChannel(item, index, token))
              .filter(Boolean);

            if (channels.length > 0) {
              return res.json({ channels, source: targetUrl });
            }
          }
          errors.push(`${targetUrl} => JSON found but no channel array/stream fields matched`);
        } catch {
          errors.push(`${targetUrl} => not JSON/M3U, preview: ${responseText.substring(0, 120)}`);
        }
      } catch (err: any) {
        errors.push(`${targetUrl} => ${err.name === "AbortError" ? "timeout" : err.message}`);
      }
    }

    // Important: never silently show simulated/fallback channels in real API mode.
    return res.status(502).json({
      error: "Could not load channels from AMR TV API. Please check API base URL/token and endpoint format.",
      tried: candidates,
      details: errors,
    });
  });


  // API - 4. Authenticated HLS/TS proxy. This fixes Android-only streams that require headers.
  app.get("/api/hls-proxy", async (req, res) => {
    res.setHeader("Access-Control-Allow-Origin", "*");
    res.setHeader("Access-Control-Allow-Headers", "Range, Content-Type, Authorization, X-API-Key, Token");
    const target = String(req.query.url || "");
    const token = normalizeApiToken(String(req.query.token || req.headers["x-auth-token"] || req.headers.authorization || "").replace(/^Bearer\s+/i, ""));
    if (!target || !/^https?:\/\//i.test(target)) {
      return res.status(400).send("Missing or invalid stream URL");
    }

    try {
      const response = await fetch(target, {
        method: "GET",
        headers: { ...buildAuthHeaders(token, target), ...(req.headers.range ? { Range: String(req.headers.range) } : {}) },
      });

      const contentType = response.headers.get("content-type") || "";
      const lowerTarget = target.toLowerCase();

      if (!response.ok) {
        const txt = await response.text().catch(() => "");
        return res.status(response.status).send(txt || `Stream proxy HTTP ${response.status}`);
      }

      if (contentType.includes("mpegurl") || contentType.includes("m3u") || lowerTarget.includes(".m3u8")) {
        const manifest = await response.text();
        res.setHeader("Content-Type", "application/vnd.apple.mpegurl");
        res.setHeader("Cache-Control", "no-cache, no-store, must-revalidate");
        return res.send(rewriteM3U8Manifest(manifest, target, token));
      }

      const body = Buffer.from(await response.arrayBuffer());
      res.setHeader("Content-Type", contentType || (lowerTarget.includes(".ts") ? "video/mp2t" : "application/octet-stream"));
      res.setHeader("Cache-Control", "no-cache");
      return res.send(body);
    } catch (err: any) {
      return res.status(502).send(`Stream proxy failed: ${err.message || err}`);
    }
  });

  // API - 5. Stream URL Dispatcher
  app.get("/api/channels/stream/:id", async (req, res) => {
    const authHeader = req.headers.authorization;
    const channelId = req.params.id;

    if (!authHeader) {
      return res.status(401).json({ error: "Unauthorized. Stream retrieval requires authentication." });
    }

    const proxy = getProxyDetails(req, `/channels/stream/${channelId}`);
    if (proxy.active) {
      try {
        console.log(`[PROXY] Stream dispatch for channel: ${channelId}`);
        // Check if it's one of our local BD channels first
        const localBdChannel = BD_CHANNELS.find(c => c.id === channelId);
        if (localBdChannel) {
          return res.json({
            streamUrl: localBdChannel.streamUrl,
            backupStreamUrl: localBdChannel.backupStreamUrl || localBdChannel.streamUrl,
            token: "local_verified"
          });
        }

        const response = await fetch(proxy.url, {
          method: "GET",
          headers: {
            "Authorization": proxy.token ? `Bearer ${proxy.token}` : authHeader,
            "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36",
          }
        });

        if (response.ok) {
          const data = await response.json();
          return res.json(data);
        }
      } catch (err) {
        console.error("[PROXY] Stream dispatch failed, falling back to local list matching.");
      }
    }

    // Default mock behavior
    const channel = [...MOCK_CHANNELS, ...BD_CHANNELS].find(c => c.id === channelId);
    if (!channel) {
      return res.status(404).json({ error: "Channel not found" });
    }

    res.json({
      streamUrl: channel.streamUrl,
      backupStreamUrl: channel.backupStreamUrl || channel.streamUrl,
      token: `dns_verified_relay_token_${Math.floor(Math.random() * 999999)}`
    });
  });

  // API - 5. Remote Gateway Connection Prober
  app.post("/api/probe", async (req, res) => {
    let { baseUrl, token } = req.body;
    if (!baseUrl) {
      return res.status(400).json({ error: "Base URL is required to execute diagnostics." });
    }

    if (!baseUrl.startsWith("http://") && !baseUrl.startsWith("https://")) {
      baseUrl = "https://" + baseUrl;
    }

    const diagnostics: any[] = [];
    const endpoints = ["", "/channels", "/api/v1/channels", "/streams"];

    for (const ep of endpoints) {
      const targetUrl = `${baseUrl.replace(/\/$/, "")}${ep}`;
      try {
        const controller = new AbortController();
        const timeoutId = setTimeout(() => controller.abort(), 4000); // 4-second timeout limit

        const response = await fetch(targetUrl, {
          method: "GET",
          headers: {
            "Authorization": token ? `Bearer ${token}` : "",
            "Token": token || "",
            "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36",
          },
          signal: controller.signal
        });

        clearTimeout(timeoutId);
        const contentType = response.headers.get("content-type") || "";
        const bodyTxt = await response.text();
        const isJSON = contentType.includes("application/json") || bodyTxt.trim().startsWith("[") || bodyTxt.trim().startsWith("{");
        const isM3U = bodyTxt.includes("#EXTM3U");

        diagnostics.push({
          endpoint: ep || "/",
          status: response.status,
          ok: response.ok,
          type: isM3U ? "M3U Playlist (HLS)" : (isJSON ? "JSON Directory" : "Plaintext/Markup"),
          size: bodyTxt.length,
          preview: bodyTxt.substring(0, 200) + (bodyTxt.length > 200 ? "..." : "")
        });
      } catch (err: any) {
        diagnostics.push({
          endpoint: ep || "/",
          ok: false,
          error: err.name === "AbortError" ? "Gateway Connection Timeout" : err.message
        });
      }
    }

    res.json({
      baseUrl,
      success: diagnostics.some(d => d.ok),
      details: diagnostics
    });
  });

  // Vite integration
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = process.env.APP_ROOT ? path.join(process.env.APP_ROOT, "dist") : path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Live TV express server booting and running on http://0.0.0.0:${PORT}`);
  });
}

startServer();
