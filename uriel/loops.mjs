// One lossless stream. FL, FR and FC carry dry, normal and linear respectively.
// Split them into mono sources before connecting anything to the speakers.
export const tracks=['dry','normal','linear']

function measure(buffer){
  if(buffer.numberOfChannels!==1||Math.abs(buffer.duration-6)>.001)throw Error('Invalid loop')
  let sum=0
  for(const x of buffer.getChannelData(0))sum+=x*x
  if(!Number.isFinite(sum)||sum<=0)throw Error('Invalid samples')
  return {buffer,rms:Math.sqrt(sum/buffer.length)}
}

export async function loadLoops(ctx,signal,request=fetch){
  function checkActive(){
    if(signal.aborted)throw new DOMException('Canceled','AbortError')
  }
  async function decode(path){
    checkActive()
    const res=await request(path,{signal})
    if(!res.ok)throw Error('Missing audio')
    const bytes=await res.arrayBuffer()
    checkActive()
    const audio=await ctx.decodeAudioData(bytes)
    checkActive()
    return audio
  }
  let clips
  try{
    const pack=await decode('versions.flac')
    if(pack.numberOfChannels!==tracks.length||Math.abs(pack.duration-6)>.001)throw Error('Invalid package')
    clips=tracks.map((_,i)=>{
      const mono=ctx.createBuffer(1,pack.length,pack.sampleRate)
      mono.copyToChannel(pack.getChannelData(i),0)
      return measure(mono)
    })
  }catch{
    // A browser can support WAV decoding without multichannel FLAC.
    checkActive()
    clips=await Promise.all(tracks.map(async name=>measure(await decode(name+'.wav'))))
  }
  if(clips.some(c=>c.buffer.length!==clips[0].buffer.length))throw Error('Unaligned loops')
  const min=Math.min(...clips.map(c=>c.rms))
  for(const c of clips)c.scale=min/c.rms
  return clips
}
