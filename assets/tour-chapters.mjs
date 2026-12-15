// Keep ordinary visits lightweight. Only a transcript link requests a video frame.
const chapters=['0.000','11.666','23.500','35.791','48.291']
const params=new URLSearchParams(location.search)
const start=params.get('at')
const video=document.querySelector('#tour video')
const language=document.querySelector('header .language')
const other=language.href

function syncNavigation(){
  // A return from a practice case should reveal the list even in browsers
  // that don't expand a closed disclosure for a fragment navigation.
  if(location.hash==='#examples')document.querySelector('#examples').closest('details').open=true
  const url=new URL(other)
  if(['#work','#about','#tour','#examples'].includes(location.hash))url.hash=location.hash
  if(url.hash==='#tour' && chapters.includes(start))url.searchParams.set('at',start)
  language.href=url.href
}
syncNavigation()
window.addEventListener('hashchange',syncNavigation)

if(location.hash==='#tour' && chapters.includes(start)){
  video.addEventListener('loadedmetadata',()=>{
    video.currentTime=Number(start)
    if(location.hash==='#tour' && document.activeElement===document.body){
      video.focus({preventScroll:true})
      video.scrollIntoView({block:'center'})
    }
  },{once:true})
  video.preload='auto'
  video.load()
}
