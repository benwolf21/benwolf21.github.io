// Keep ordinary visits lightweight. Only a transcript link requests a video frame.
const chapters=['0.000','11.666','23.500','35.791','48.291']
const params=new URLSearchParams(location.search)
const start=params.get('at')
const video=document.querySelector('#tour video')
const language=document.querySelector('header .language')
const other=language.href

function updateLanguage(){
  const url=new URL(other)
  if(['#work','#about','#tour'].includes(location.hash))url.hash=location.hash
  if(url.hash==='#tour' && chapters.includes(start))url.searchParams.set('at',start)
  language.href=url.href
}
updateLanguage()
window.addEventListener('hashchange',updateLanguage)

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
