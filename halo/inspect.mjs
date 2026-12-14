// Inspect the two demo masters before Web Audio resamples them for the device.
// Keep the shipped pair strict even when accepting other local exports.
export function inspect(buffer,{local=false}={}) {
  const data = new DataView(buffer)
  const tag = offset => data.getUint32(offset)
  const word = offset => data.getUint16(offset, true)
  const long = offset => data.getUint32(offset, true)
  const invalid = () => {throw new Error('Invalid PCM WAV')}
  if (data.byteLength < 44 || tag(0) !== 0x52494646 || tag(8) !== 0x57415645 ||
      long(4) + 8 !== data.byteLength) invalid()
  let rate, start, bytes, channels, bits, stride
  for (let i=12; i<data.byteLength;) {
    if (i+8 > data.byteLength) invalid()
    const size=long(i+4), end=i+8+size+(size%2)
    if (end > data.byteLength) invalid()
    if (tag(i) === 0x666d7420) {
      if (rate || size<16 || word(i+8)!==1) invalid()
      channels=word(i+10)
      bits=word(i+22)
      if (![1,2].includes(channels) || ![16,24].includes(bits)) invalid()
      if (!local && (channels!==2 || bits!==16)) invalid()
      stride=channels*bits/8
      rate=long(i+12)
      if (!rate || word(i+20)!==stride || long(i+16)!==rate*stride) invalid()
    } else if (tag(i) === 0x64617461) {
      if (!rate || start || !size || size%stride) invalid()
      start=i+8
      bytes=size
    }
    i=end
  }
  if (!start || !rate) invalid()
  const scale=2**(bits-1)
  const maxima=Array(channels).fill(0)
  let limits=0
  for(let frame=start;frame<start+bytes;frame+=stride) {
    for(let channel=0;channel<channels;channel++) {
      const offset=frame+channel*(bits/8)
      // The signed high byte extends the 24-bit sign without reading past EOF.
      const value=bits===16 ? data.getInt16(offset,true) :
        data.getUint16(offset,true)+data.getInt8(offset+2)*65536
      maxima[channel]=Math.max(maxima[channel],Math.abs(value))
      if(value===-scale || value===scale-1) limits++
    }
  }
  const peaks=maxima.map(n=>20*Math.log10(n/scale))
  return {rate,frames:bytes/stride,peak:Math.max(...peaks),bits,channels,peaks,limits}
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
    results.push(inspect(data,{local:true}))
  }
  return results
}

export function durationLabel(ms,lang) {
  // A single frame at 48 kHz is only 0.021 ms.
  if(ms!==0 && Math.abs(ms)<0.001) return ms.toLocaleString(lang,{notation:'scientific',maximumSignificantDigits:3})+' ms'
  return ms.toLocaleString(lang,{minimumFractionDigits:1,maximumFractionDigits:3})+' ms'
}
