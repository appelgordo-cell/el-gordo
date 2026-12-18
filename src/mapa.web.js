// Versión web del mapa (usa un iframe en lugar de WebView). Mantiene el mismo contrato que mapa.js.
import React, { useEffect, useMemo, useRef, useState } from "react";
import { View, Text, TextInput, Alert } from "react-native";
import { Btn } from "./ui";
import { C } from "./theme";

const seguro = (o) => JSON.stringify(o).replace(/</g, "\\u003c");
function mapaHTML(pins, pick, ini) {
  return `<!doctype html><html><head><meta name="viewport" content="width=device-width,initial-scale=1"><link rel="stylesheet" href="https://unpkg.com/leaflet@1.9.4/dist/leaflet.css"/><script src="https://unpkg.com/leaflet@1.9.4/dist/leaflet.js"></script><style>html,body,#m{height:100%;margin:0}.pin{font-size:30px;line-height:30px;text-shadow:0 2px 3px #0006}</style></head><body><div id="m"></div><script>
var pins=${seguro(pins)},pick=${pick ? "true" : "false"},ini=${seguro(ini || null)};
var map=L.map('m').setView([-34.6,-58.4],11);
L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png',{maxZoom:19,attribution:'© OpenStreetMap'}).addTo(map);
var ic=L.divIcon({className:'pin',html:'📍',iconSize:[30,30],iconAnchor:[15,30]}),mk=[],cur=null;
function post(o){window.parent.postMessage(JSON.stringify(o),'*')}
pins.forEach(function(p){var m=L.marker([p.lat,p.lng],{icon:ic}).addTo(map);var b=document.createElement('b');b.textContent=p.n;m.bindPopup(b);m.on('click',function(){post({t:'open',id:p.id})});mk.push(m)});
if(mk.length){map.fitBounds(L.featureGroup(mk).getBounds().pad(.3),{maxZoom:15})}
function setPin(la,lo){if(cur)map.removeLayer(cur);cur=L.marker([la,lo],{icon:ic}).addTo(map);post({t:'pick',lat:la,lng:lo})}
function ponerPin(la,lo){map.setView([la,lo],16);setPin(la,lo)}
if(pick){map.on('click',function(e){setPin(e.latlng.lat,e.latlng.lng)});if(ini)ponerPin(ini.lat,ini.lng)}
function buscar(q){fetch('https://nominatim.openstreetmap.org/search?format=json&limit=1&q='+encodeURIComponent(q)).then(function(r){return r.json()}).then(function(a){if(a[0]){ponerPin(+a[0].lat,+a[0].lon)}else post({t:'nf'})}).catch(function(){post({t:'err'})})}
</script></body></html>`;
}
const marco = (h) => ({ height: h, borderWidth: 2.5, borderColor: C.ink, borderRadius: 14, overflow: "hidden" });

function useMensajes(fn) {
  const ref = useRef(fn); ref.current = fn;
  useEffect(() => {
    const h = (e) => { try { ref.current(JSON.parse(e.data)); } catch (err) {} };
    window.addEventListener("message", h); return () => window.removeEventListener("message", h);
  }, []);
}

export function MapaVer({ pins, onOpen, height = 260 }) {
  const html = useMemo(() => mapaHTML(pins, false), [JSON.stringify(pins)]);
  useMensajes((m) => { if (m.t === "open" && onOpen) onOpen(m.id); });
  return (<View style={marco(height)}><iframe srcDoc={html} title="Mapa" style={{ border: 0, width: "100%", height: "100%" }} /></View>);
}

export function MapaPick({ ini, onPick, height = 300 }) {
  const ref = useRef(null); const [q, setQ] = useState("");
  const html = useMemo(() => mapaHTML([], true, ini), []);
  useMensajes((m) => {
    if (m.t === "pick") onPick({ lat: m.lat, lng: m.lng });
    else if (m.t === "nf") Alert.alert("No se encontró ese lugar", "Probá con otra dirección o tocá el mapa para marcarlo.");
    else if (m.t === "err") Alert.alert("No se pudo buscar", "Revisá tu conexión o tocá el mapa para marcar el lugar.");
  });
  const buscar = () => { if (q.trim() && ref.current && ref.current.contentWindow && ref.current.contentWindow.buscar) ref.current.contentWindow.buscar(q.trim()); };
  return (
    <View>
      <View style={{ flexDirection: "row", gap: 8, marginBottom: 8, alignItems: "center" }}>
        <TextInput value={q} onChangeText={setQ} placeholder="Buscar dirección o lugar en el mapa" onSubmitEditing={buscar} returnKeyType="search"
          style={{ flex: 1, backgroundColor: C.card, borderWidth: 2, borderColor: C.ink, borderRadius: 10, padding: 10, fontSize: 15, minHeight: 50 }} />
        <Btn title="🔍 Buscar" onPress={buscar} />
      </View>
      <View style={marco(height)}><iframe ref={ref} srcDoc={html} title="Mapa" style={{ border: 0, width: "100%", height: "100%" }} /></View>
      <Text style={{ color: C.mut, marginTop: 6, fontSize: 12 }}>Tocá el mapa para marcar el lugar exacto.</Text>
    </View>
  );
}
