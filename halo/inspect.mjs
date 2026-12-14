// Inspect the two demo masters before Web Audio resamples them for the device.
// This intentionally supports only standard stereo PCM16 RIFF files.
export function inspect(buffer) {
  const data = new DataView(buffer)
  const tag = offset => data.getUint32(offset)
  const word = offset => data.getUint16(offset, true)
  const long = offset => data.getUint32(offset, true)
  const invalid = () => {throw new Error('Invalid stereo PCM16 WAV')}
  if (data.byteLength < 44 || tag(0) !== 0x52494646 || tag(8) !== 0x57415645 ||
      long(4) + 8 !== data.byteLength) invalid()
  let rate, start, bytes
  for (let i=12; i<data.byteLength;) {
    if (i+8 > data.byteLength) invalid()
    const size=long(i+4), end=i+8+size+(size%2)
    if (end > data.byteLength) invalid()
    if (tag(i) === 0x666d7420) {
      if (rate || size<16 || word(i+8)!==1 || word(i+10)!==2 ||
          word(i+20)!==4 || word(i+22)!==16) invalid()
      rate=long(i+12)
      if (!rate || long(i+16)!==rate*4) invalid()
    } else if (tag(i) === 0x64617461) {
      if (start || !size || size%4) invalid()
      start=i+8
      bytes=size
    }
    i=end
  }
  if (!start || !rate) invalid()
  let peak=0
  for (let i=start; i<start+bytes; i+=2) {
    peak=Math.max(peak, Math.abs(data.getInt16(i,true)))
  }
  return {rate,frames:bytes/4,peak:20*Math.log10(peak/32768)}
}

export function compare(a,b,simulate=false) {
  const candidate=simulate ? {...b,rate:44100} : b
  const seconds=candidate.frames/candidate.rate
  const deltaMs=1000*(seconds-a.frames/a.rate)
  const issue=a.rate!==candidate.rate ? 'rate' : a.frames!==candidate.frames ? 'length' : 'match'
  return {candidate,seconds,deltaMs,issue}
}

// Bound the memory used by the browser. Read one clip at a time and keep
// only its measurements. Neither a file name nor a path enters the result.
export const limit=16*1024*1024
export async function readPair(pair,signal) {
  if(pair.length!==2 || pair.some(file=>!file || !file.size || file.size>limit)) {
    throw new RangeError('Choose two clips within the size limit')
  }
  const results=[]
  for(const file of pair){
    signal.throwIfAborted()
    const data=await file.arrayBuffer()
    signal.throwIfAborted()
    results.push(inspect(data))
  }
  return results
}

export function durationLabel(ms,lang) {
  // A single frame at 48 kHz is only 0.021 ms.
  if(ms!==0 && Math.abs(ms)<0.001) return ms.toLocaleString(lang,{notation:'scientific',maximumSignificantDigits:3})+' ms'
  return ms.toLocaleString(lang,{minimumFractionDigits:1,maximumFractionDigits:3})+' ms'
}
