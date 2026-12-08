import crypto from 'crypto';

/**
 * AWS Signature Version 4 for S3-compatible storage (Cloudflare R2 speaks
 * the S3 API). Small and dependency-free: we only need PUT and DELETE of
 * single objects. Spec: https://docs.aws.amazon.com/AmazonS3/latest/API/sig-v4-header-based-auth.html
 */

const sha256Hex = (data) => crypto.createHash('sha256').update(data).digest('hex');
const hmac = (key, data) => crypto.createHmac('sha256', key).update(data).digest();

export const EMPTY_PAYLOAD_HASH = sha256Hex('');
export const payloadHash = (body) => sha256Hex(body ?? '');

// RFC 3986 encoding of each path segment, as S3 expects (slashes kept).
const encodePath = (pathname) => pathname
  .split('/')
  .map((segment) => encodeURIComponent(decodeURIComponent(segment)).replace(/[!'()*]/g, (c) => `%${c.charCodeAt(0).toString(16).toUpperCase()}`))
  .join('/');

const amzDates = (date) => {
  const iso = date.toISOString().replace(/[:-]|\.\d{3}/g, ''); // 20130524T000000Z
  return { amzDate: iso, dateStamp: iso.slice(0, 8) };
};

/**
 * Returns the headers to send (including Authorization) for one request.
 *   headers — extra headers to sign (e.g. content-type, range); host and
 *             x-amz-* are added here.
 */
export const signS3Request = ({
  method, url, headers = {}, bodyHash = EMPTY_PAYLOAD_HASH,
  accessKeyId, secretAccessKey, region = 'auto', service = 's3', date = new Date(),
}) => {
  const u = new URL(url);
  const { amzDate, dateStamp } = amzDates(date);

  const all = {
    ...Object.fromEntries(Object.entries(headers).map(([k, v]) => [k.toLowerCase(), String(v).trim()])),
    host: u.host,
    'x-amz-content-sha256': bodyHash,
    'x-amz-date': amzDate,
  };
  const names = Object.keys(all).sort();
  const canonicalHeaders = names.map((n) => `${n}:${all[n]}\n`).join('');
  const signedHeaders = names.join(';');

  const query = [...u.searchParams.entries()]
    .map(([k, v]) => [encodeURIComponent(k), encodeURIComponent(v)])
    .sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0))
    .map(([k, v]) => `${k}=${v}`)
    .join('&');

  const canonicalRequest = [method.toUpperCase(), encodePath(u.pathname), query, canonicalHeaders, signedHeaders, bodyHash].join('\n');
  const scope = `${dateStamp}/${region}/${service}/aws4_request`;
  const stringToSign = ['AWS4-HMAC-SHA256', amzDate, scope, sha256Hex(canonicalRequest)].join('\n');

  const signingKey = hmac(hmac(hmac(hmac(`AWS4${secretAccessKey}`, dateStamp), region), service), 'aws4_request');
  const signature = crypto.createHmac('sha256', signingKey).update(stringToSign).digest('hex');

  const { host, ...toSend } = all;
  return {
    ...toSend,
    authorization: `AWS4-HMAC-SHA256 Credential=${accessKeyId}/${scope}, SignedHeaders=${signedHeaders}, Signature=${signature}`,
  };
};
