const $=s=>document.querySelector(s);
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));

function ytId(u){const m=String(u).match(/(?:youtube\.com\/(?:watch\?v=|shorts\/|embed\/|live\/)|youtu\.be\/)([\w-]{11})/);return m&&m[1];}
function videoEmbed(u){
  if(!u)return '';
  const y=ytId(u);if(y)return `<iframe src="https://www.youtube.com/embed/${y}?autoplay=1&rel=0" allow="autoplay;encrypted-media;fullscreen" allowfullscreen></iframe>`;
  const v=String(u).match(/vimeo\.com\/(\d+)/);if(v)return `<iframe src="https://player.vimeo.com/video/${v[1]}?autoplay=1" allow="autoplay;fullscreen" allowfullscreen></iframe>`;
  if(/facebook\.com|fb\.watch/.test(u))return `<iframe src="https://www.facebook.com/plugins/video.php?href=${encodeURIComponent(u)}&show_text=false" allow="autoplay;encrypted-media;fullscreen" allowfullscreen></iframe>`;
  const t=String(u).match(/tiktok\.com\/.*video\/(\d+)/);if(t)return `<iframe src="https://www.tiktok.com/embed/v2/${t[1]}" allowfullscreen></iframe>`;
  return `<video src="${esc(u)}" controls autoplay playsinline preload="metadata"></video>`;
}
