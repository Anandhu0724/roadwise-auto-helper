// The map page: bundled Leaflet drawing OpenStreetMap tiles, darkened to match the app.
import { LEAFLET_CSS, LEAFLET_JS } from "./leaflet-source";

export type MapPoint = { latitude: number; longitude: number };

export type MapData = {
  center: MapPoint;
  zoom: number;
  pin: MapPoint | null;
  markers: (MapPoint & { id: string; label: string })[];
  selectedId: string | null;
  radiusKm: number | null;
};

export type MapMessage =
  | { type: "ready" }
  | { type: "pick"; latitude: number; longitude: number }
  | { type: "select"; id: string };

export const MAP_HTML = `<!DOCTYPE html>
<html><head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, maximum-scale=1, user-scalable=no">
<style>${LEAFLET_CSS}
html,body,#map{margin:0;height:100%;background:#0f1217}
.leaflet-tile-pane{filter:invert(1) hue-rotate(185deg) brightness(.95) contrast(.88) saturate(.55)}
.leaflet-control-attribution{background:rgba(10,12,16,.75)!important;color:#96a0ac;font:10px sans-serif}
.leaflet-control-attribution a{color:#96a0ac}
.pin{width:18px;height:18px;border-radius:50%;background:#ffb224;border:3px solid #0a0c10;box-shadow:0 0 0 3px rgba(255,178,36,.45),0 0 18px 6px rgba(255,178,36,.35)}
.shop{width:14px;height:14px;border-radius:4px;background:#1f6bff;border:2px solid #eef1f5;transform:rotate(45deg)}
.shop.on{width:20px;height:20px;background:#69a4ff;box-shadow:0 0 14px 4px rgba(105,164,255,.6)}
</style>
</head><body><div id="map"></div>
<script>${LEAFLET_JS}</script>
<script>
(function(){
  var map=L.map('map',{zoomControl:false,attributionControl:true}).setView([20.59,78.96],4);
  map.attributionControl.setPrefix(false);
  L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png',{maxZoom:19,attribution:'© OpenStreetMap contributors'}).addTo(map);
  var layer=L.layerGroup().addTo(map), centerKey='';
  function send(message){
    var text=JSON.stringify(message);
    if(window.ReactNativeWebView) window.ReactNativeWebView.postMessage(text);
    else window.parent.postMessage(text,'*');
  }
  function icon(cls,size){return L.divIcon({className:'',html:'<div class="'+cls+'"></div>',iconSize:[size,size],iconAnchor:[size/2,size/2]})}
  window.render=function(data){
    var key=data.center.latitude+','+data.center.longitude+','+data.zoom;
    if(key!==centerKey){centerKey=key;map.setView([data.center.latitude,data.center.longitude],data.zoom,{animate:false});}
    layer.clearLayers();
    if(data.pin&&data.radiusKm) L.circle([data.pin.latitude,data.pin.longitude],{radius:data.radiusKm*1000,color:'#ffb224',weight:1,opacity:.6,fillOpacity:.04,interactive:false}).addTo(layer);
    data.markers.forEach(function(m){
      var on=m.id===data.selectedId;
      L.marker([m.latitude,m.longitude],{icon:icon(on?'shop on':'shop',on?20:14),title:m.label,zIndexOffset:on?500:0})
        .on('click',function(){send({type:'select',id:m.id})}).addTo(layer);
    });
    if(data.pin) L.marker([data.pin.latitude,data.pin.longitude],{icon:icon('pin',18),title:'Your pin',zIndexOffset:1000}).addTo(layer);
  };
  map.on('click',function(e){send({type:'pick',latitude:e.latlng.lat,longitude:e.latlng.wrap().lng})});
  window.addEventListener('message',function(e){
    try{var d=typeof e.data==='string'?JSON.parse(e.data):e.data;if(d&&d.type==='render')window.render(d.data)}catch(_){}
  });
  new ResizeObserver(function(){map.invalidateSize()}).observe(document.getElementById('map'));
  send({type:'ready'});
})();
</script>
</body></html>`;

export function readMapMessage(raw: unknown): MapMessage | null {
  if (typeof raw !== "string") return null;
  try {
    const message = JSON.parse(raw) as MapMessage;
    if (message.type === "ready" || message.type === "pick" || message.type === "select") return message;
  } catch {
    return null;
  }
  return null;
}
