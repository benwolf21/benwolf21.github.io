// Two independent plucked parts in a generated 24-bit stereo WAV.
export const rate=48000
const frames=rate*3
const parts=[[48,55,59,62,52,59,62,66],[67,71,74,78,76,74,71,67]]
const dynamics=[[1,.48,.72,.62,.91,.5,.76,.38],[.58,.74,1,.55,.7,.94,.64,.45]]
function note(frame,side){
  const step=frames/8
  const t=(frame%step)/rate
  const beat=Math.floor(frame/step)
  const pitch=parts[side][beat]
  const phase=2*Math.PI*440*2**((pitch-69)/12)*t
  const envelope=Math.min(1,t*180,(step/rate-t)*80)*Math.exp(-7*t)
  return Math.round(1200000*dynamics[side][beat]*envelope*(Math.sin(phase)+.25*Math.sin(2*phase)+.09*Math.sin(3*phase)))
}

export function render(mode){
  if(!['source','missing','duplicate','boost','reroute'].includes(mode))throw Error('Unknown route')
  const buffer=new ArrayBuffer(44+frames*6)
  const view=new DataView(buffer)
  const tag=(at,str)=>[...str].forEach((c,i)=>view.setUint8(at+i,c.charCodeAt(0)))
  const short=(at,v)=>view.setUint16(at,v,true)
  const long=(at,v)=>view.setUint32(at,v,true)
  tag(0,'RIFF')
  long(4,buffer.byteLength-8)
  tag(8,'WAVEfmt ')
  long(16,16)
  short(20,1)
  short(22,2)
  long(24,rate)
  long(28,rate*6)
  short(32,6)
  short(34,24)
  tag(36,'data')
  long(40,frames*6)
  function write(at,value){
    short(at,value)
    view.setInt8(at+2,value>>16)
  }
  for(let i=0;i<frames;i++){
    const right=note(i,1)
    const left=mode==='source'||mode==='reroute'?note(i,0):mode==='duplicate'?right:0
    const gain=mode==='boost'?2:1
    write(44+i*6,left*gain)
    write(47+i*6,right*gain)
  }
  return buffer
}

// Only for the fixed-format, unprocessed exercise. Count a frame once per
// channel if any of its three bytes differs from the original.
export function differences(source,output){
  if(source.byteLength!==output.byteLength)throw Error('Length changed')
  const a=new Uint8Array(source), b=new Uint8Array(output)
  const changed=[0,0]
  for(let i=44,side=0;i<a.length;i+=3,side=1-side){
    if(a[i]!==b[i]||a[i+1]!==b[i+1]||a[i+2]!==b[i+2])changed[side]++
  }
  return changed
}

// Monitor one side through both speakers. Never edit the stereo evidence.
// Input is the fixed 44-byte header and interleaved PCM24 from render().
export function isolate(buffer, side){
  if(side!==0 && side!==1)throw RangeError('Expected left or right')
  const preview=new Uint8Array(buffer.slice(0))
  for(let frame=44;frame<preview.length;frame+=6){
    const from=frame+side*3
    const to=frame+(1-side)*3
    preview[to]=preview[from]
    preview[to+1]=preview[from+1]
    preview[to+2]=preview[from+2]
  }
  return preview.buffer
}
