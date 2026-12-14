import { useEffect, useMemo, useState } from 'react';
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { ArrowDownToLine, BarChart3, Building2, CarFront, Check, ChevronRight, CircleHelp, Clock3, Download, House, Ruler, Trash2 } from 'lucide-react';

type Features = { area: number; rooms: number; age: number; floor: number; zone: number; garage: number };
type RecordItem = { id: number; time: string; features: Features; price: number; preset?: string };
const initial: Features = { area: 85, rooms: 3, age: 10, floor: 5, zone: 2, garage: 0 };
const zones = ['Ən ucuz', 'Ucuz', 'Orta', 'Yaxşı', 'Mərkəz'];
const presets: { name: string; note: string; data: Features }[] = [
  { name: 'Mərkəzdə 3 otaqlı', note: '110 m² · Mərkəz · 8-ci mərtəbə', data: { area: 110, rooms: 3, zone: 4, age: 5, floor: 8, garage: 1 } },
  { name: 'Ucuz 1 otaqlı', note: '42 m² · Ucuz zona · 3-cü mərtəbə', data: { area: 42, rooms: 1, zone: 1, age: 25, floor: 3, garage: 0 } },
  { name: 'Lüks Villa / Mənzil', note: '210 m² · Mərkəz · 12-ci mərtəbə', data: { area: 210, rooms: 5, zone: 4, age: 2, floor: 12, garage: 1 } },
];

function estimate(f: Features) {
  const zoneRate = [0.7, 0.83, 1, 1.18, 1.42][f.zone];
  const ageFactor = Math.max(0.68, 1 - f.age * 0.0065);
  const floorFactor = 0.91 + Math.min(f.floor, 10) * 0.012 + (f.floor > 10 ? (f.floor - 10) * 0.003 : 0);
  const roomFit = 1 + Math.min(0.08, Math.max(-0.06, (f.rooms - f.area / 32) * 0.018));
  const areaRate = 1770 + Math.sqrt(f.area) * 36 + f.area * 1.4;
  return Math.round((f.area * areaRate * zoneRate * ageFactor * floorFactor * roomFit + (f.garage ? 11500 : 0)) / 100) * 100;
}
const money = (n: number) => new Intl.NumberFormat('az-AZ', { maximumFractionDigits: 0 }).format(n);
const timeLabel = () => new Intl.DateTimeFormat('az-AZ', { hour: '2-digit', minute: '2-digit', second: '2-digit' }).format(new Date());

function downloadCsv(name: string, rows: string[]) {
  const blob = new Blob(['\uFEFF' + rows.join('\n')], { type: 'text/csv;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = name;
  link.click();
  URL.revokeObjectURL(url);
}
function csvRow(f: Features, price: number) {
  return [f.area, f.rooms, f.age, f.floor, zones[f.zone], f.garage, price].join(';');
}

function Field({ title, value, min, max, unit, onChange, testid }: {
  title: string; value: number; min: number; max: number; unit: string; onChange: (v: number) => void; testid: string;
}) {
  const set = (n: number) => onChange(Math.min(max, Math.max(min, Number.isFinite(n) ? n : min)));
  const [draft, setDraft] = useState(String(value));
  useEffect(() => setDraft(String(value)), [value]);
  const commit = () => {
    const n = draft.trim() === '' ? min : Number(draft);
    const normalized = Math.min(max, Math.max(min, Number.isFinite(n) ? n : min));
    setDraft(String(normalized));
    onChange(normalized);
  };
  return <div className="space-y-2.5">
    <div className="field-row">
      <label htmlFor={`${testid}-number`} className="text-[13px] font-semibold text-[#354b46]">{title}</label>
      <div className="flex items-center gap-2">
        <input id={`${testid}-number`} data-testid={`${testid}-number`} className="number-box" type="number" min={min} max={max} value={draft} onChange={e => setDraft(e.target.value)} onBlur={commit} onKeyDown={e => { if (e.key === 'Enter') e.currentTarget.blur(); }} aria-label={`${title}, ${unit}`} />
        <span className="w-9 text-xs text-[#8b9690]">{unit}</span>
      </div>
    </div>
    <input data-testid={`${testid}-slider`} className="range-input" type="range" min={min} max={max} value={value} onChange={e => set(Number(e.target.value))} aria-label={`${title} sürgüsü`} />
    <div className="flex justify-between text-[10px] text-[#9aa29d]"><span>{min} {unit}</span><span>{max} {unit}</span></div>
  </div>;
}

function App() {
  const [features, setFeatures] = useState<Features>(initial);
  const [history, setHistory] = useState<RecordItem[]>([]);
  const [notice, setNotice] = useState('');
  const price = useMemo(() => estimate(features), [features]);
  const perMeter = Math.round(price / features.area);
  const impact = useMemo(() => {
    const base = estimate(features);
    const one = (key: keyof Features, value: number) => {
      const altered = { ...features, [key]: value };
      return estimate(altered) - base;
    };
    return [
      { name: 'Sahə', value: one('area', 30) - one('area', 250), magnitude: Math.abs(one('area', 250) - one('area', 30)) },
      { name: 'Rayon zonası', value: one('zone', 4) - one('zone', 0), magnitude: Math.abs(one('zone', 4) - one('zone', 0)) },
      { name: 'Otaq sayı', value: one('rooms', 5) - one('rooms', 1), magnitude: Math.abs(one('rooms', 5) - one('rooms', 1)) },
      { name: 'Bina yaşı', value: one('age', 0) - one('age', 50), magnitude: Math.abs(one('age', 0) - one('age', 50)) },
      { name: 'Qaraj', value: one('garage', 1) - one('garage', 0), magnitude: Math.abs(one('garage', 1) - one('garage', 0)) },
      { name: 'Mərtəbə', value: one('floor', 20) - one('floor', 1), magnitude: Math.abs(one('floor', 20) - one('floor', 1)) },
    ].sort((a, b) => b.magnitude - a.magnitude);
  }, [features]);
  const update = (key: keyof Features, value: number) => setFeatures(old => ({ ...old, [key]: value }));
  const addHistory = (preset?: string) => {
    setHistory(old => [{ id: Date.now() + Math.random(), time: timeLabel(), features: { ...features }, price, preset }, ...old].slice(0, 30));
    setNotice(preset ? 'Ssenari tarixçəyə əlavə edildi.' : 'Cari proqnoz tarixçəyə əlavə edildi.');
    window.setTimeout(() => setNotice(''), 2600);
  };
  const selectPreset = (item: typeof presets[number]) => {
    setFeatures(item.data);
    const p = estimate(item.data);
    setHistory(old => [{ id: Date.now() + Math.random(), time: timeLabel(), features: item.data, price: p, preset: item.name }, ...old].slice(0, 30));
    setNotice(`${item.name} ssenarisi tətbiq edildi və tarixçəyə yazıldı.`);
    window.setTimeout(() => setNotice(''), 2600);
  };
  const exportHistory = () => {
    if (!history.length) { setNotice('İxrac üçün tarixçədə proqnoz yoxdur.'); window.setTimeout(() => setNotice(''), 2600); return; }
    const lines = ['Sahe_m2;Otaq_sayi;Bina_yasi;Mertebe;Rayon_zonasi;Qaraj;Proqnoz_AZN;Vaxt'];
    history.forEach(row => lines.push(`${csvRow(row.features, row.price)};${row.time}`));
    downloadCsv('proqnoz_tarixcesi.csv', lines);
  };
  const exportDataset = () => {
    const lines = ['Sahe_m2;Otaq_sayi;Bina_yasi;Mertebe;Rayon_zonasi;Qaraj;Qiymet_AZN'];
    for (let i = 0; i < 1500; i++) {
      const f: Features = { area: 30 + ((i * 37) % 221), rooms: 1 + ((i * 7) % 5), age: (i * 13) % 51, floor: 1 + ((i * 11) % 20), zone: (i * 3 + Math.floor(i / 5)) % 5, garage: i % 3 === 0 ? 1 : 0 };
      const variance = 0.96 + ((i * 17) % 9) / 100;
      lines.push(csvRow(f, Math.round(estimate(f) * variance)));
    }
    downloadCsv('ev_qiymetleri.csv', lines);
    setNotice('1 500 sətirlik nümunə CSV faylı hazırlandı.');
    window.setTimeout(() => setNotice(''), 2600);
  };

  return <div className="app-shell">
    <header className="topbar">
      <div className="mx-auto flex max-w-[1320px] items-center justify-between px-5 py-3.5 md:px-[30px]">
        <div className="flex items-center gap-3">
          <div className="brand-mark" aria-hidden="true">B</div>
          <div><div className="display-font text-[13px] font-extrabold tracking-tight text-[#273e39]">BAKI · DAŞINMAZ ƏMLAK</div><div className="mt-0.5 text-[10px] text-[#89938d]">Tədris təqdimatı üçün demo panel</div></div>
        </div>
        <div className="hidden items-center gap-2 rounded-full bg-[#f1f5f1] px-3 py-2 text-[11px] font-semibold text-[#4f766a] sm:flex"><span className="h-1.5 w-1.5 rounded-full bg-[#4d927c]" /> Model simulyasiyası</div>
      </div>
    </header>
    <main className="page-wrap">
      <div className="mb-6 flex flex-col justify-between gap-4 md:flex-row md:items-end">
        <div>
          <div className="section-label mb-2">Təqdimat paneli <span className="mx-1.5 text-[#c8c1b5]">/</span> Bakı</div>
          <h1 className="header-title display-font text-[30px] font-extrabold leading-tight tracking-[-.04em] text-[#243c37]">Ev qiymətlərinin proqnozlaşdırılması<br className="hidden sm:block" /> və analiz sistemi</h1>
          <p className="mt-2 max-w-2xl text-[13px] leading-6 text-[#72807a]">Əmlak xüsusiyyətlərini dəyişin və onların təxmini qiymətə təsirini real vaxtda izləyin.</p>
        </div>
        <div className="flex items-center gap-2 self-start rounded-md border border-[#e6dfd2] bg-[#fbf9f4] px-3 py-2 text-[11px] text-[#697670] md:self-auto"><CircleHelp size={14} /><span>Demo hesablaması · Rəsmi qiymətləndirmə deyil</span></div>
      </div>

      <section className="grid grid-cols-1 items-start gap-5 lg:grid-cols-[minmax(0,1.08fr)_minmax(340px,.92fr)]">
        <div className="panel overflow-hidden">
          <div className="flex items-center justify-between border-b border-[#eeeae2] px-5 py-4">
            <div><div className="section-label">Əmlak parametrləri</div><div className="mt-1 text-xs text-[#89938d]">Dəyərləri sürüşdürərək və ya daxil edərək dəyişin</div></div>
            <div className="rounded-md bg-[#edf4f0] p-2 text-[#397365]"><House size={17} /></div>
          </div>
          <div className="grid gap-x-8 gap-y-6 p-5 sm:grid-cols-2">
            <Field title="Ümumi sahə" value={features.area} min={30} max={250} unit="m²" onChange={v => update('area', v)} testid="area" />
            <Field title="Otaq sayı" value={features.rooms} min={1} max={5} unit="otaq" onChange={v => update('rooms', v)} testid="rooms" />
            <Field title="Bina yaşı" value={features.age} min={0} max={50} unit="il" onChange={v => update('age', v)} testid="age" />
            <Field title="Mərtəbə" value={features.floor} min={1} max={20} unit="mərtəbə" onChange={v => update('floor', v)} testid="floor" />
            <div className="space-y-2.5 sm:col-span-2">
              <div className="field-row"><span className="text-[13px] font-semibold text-[#354b46]">Rayon zonası</span><span data-testid="text-selected-zone" className="rounded-md bg-[#f0f5f1] px-2.5 py-1 text-[11px] font-bold text-[#397365]">{zones[features.zone]}</span></div>
              <div className="grid grid-cols-5 gap-1.5" role="group" aria-label="Rayon zonası seçimi">
                {zones.map((zone, index) => <button type="button" key={zone} data-testid={`button-zone-${index}`} aria-pressed={features.zone === index} onClick={() => update('zone', index)} className={`rounded-md border px-1 py-2 text-[10px] font-semibold transition-colors sm:text-[11px] ${features.zone === index ? 'border-[#397365] bg-[#eaf3ef] text-[#285f52]' : 'border-[#e8e3da] bg-white text-[#77817b] hover:bg-[#f8f8f5]'}`}>{zone}</button>)}
              </div>
            </div>
            <div className="flex items-center justify-between rounded-lg border border-[#e8e3da] bg-[#fbfaf7] px-3.5 py-3 sm:col-span-2">
              <div className="flex items-center gap-3"><div className="rounded-md bg-[#edf2ef] p-2 text-[#58766d]"><CarFront size={16} /></div><div><div className="text-[13px] font-semibold text-[#354b46]">Qaraj</div><div className="mt-0.5 text-[10px] text-[#87918b]">Şəxsi qarajın mövcudluğu</div></div></div>
              <button type="button" data-testid="toggle-garage" role="switch" aria-checked={features.garage === 1} onClick={() => update('garage', features.garage ? 0 : 1)} className={`relative h-6 w-11 rounded-full transition-colors ${features.garage ? 'bg-[#287465]' : 'bg-[#c9cec8]'}`}><span className={`absolute top-[3px] h-[18px] w-[18px] rounded-full bg-white shadow-sm transition-transform ${features.garage ? 'translate-x-[21px]' : 'translate-x-[3px]'}`} /></button>
            </div>
          </div>
        </div>

        <div className="space-y-5">
          <div className="overflow-hidden rounded-xl bg-[#245c52] text-white shadow-sm">
            <div className="flex items-center justify-between px-5 pt-5"><div className="text-[10px] font-bold uppercase tracking-[.13em] text-[#b6d2c8]">Təxmini bazar qiyməti</div><div className="rounded-md bg-white/10 p-2"><Building2 size={16} /></div></div>
            <div className="px-5 pb-5 pt-4">
              <div data-testid="text-estimated-price" aria-live="polite" className="metric-value text-[38px] font-extrabold leading-none sm:text-[42px]">{money(price)} <span className="text-[19px] font-semibold tracking-normal">₼</span></div>
              <div className="mt-2 flex items-center gap-2 text-xs text-[#c6ddd5]"><Ruler size={13} /> {money(perMeter)} ₼ / m²</div>
              <div className="mt-5 border-t border-white/15 pt-4">
                <div className="flex items-center justify-between text-[11px] text-[#d6e5df]"><span>{features.area} m² · {features.rooms} otaq · {zones[features.zone]}</span><span>{features.age} il</span></div>
                <button type="button" data-testid="button-record-prediction" onClick={() => addHistory()} className="mt-4 flex w-full items-center justify-center gap-2 rounded-md bg-white px-4 py-2.5 text-xs font-bold text-[#245c52] transition hover:bg-[#f0f5f2]"><Check size={15} /> Proqnozu tarixçəyə əlavə et</button>
              </div>
            </div>
          </div>
          <div className="panel p-5">
            <div className="mb-3 flex items-center justify-between"><div><div className="section-label">Sürətli ssenarilər</div><p className="mt-1 text-[11px] text-[#8a948e]">Nümunə parametrləri bir kliklə tətbiq edin</p></div><ChevronRight size={16} className="text-[#9ba49f]" /></div>
            <div className="grid gap-2 sm:grid-cols-3 lg:grid-cols-1 xl:grid-cols-3">
              {presets.map(item => <button key={item.name} type="button" data-testid={`button-preset-${presets.indexOf(item)}`} onClick={() => selectPreset(item)} className="scenario"><strong>{item.name}</strong><span>{item.note}</span></button>)}
            </div>
          </div>
        </div>
      </section>

      <section className="mt-5 grid grid-cols-1 gap-5 lg:grid-cols-[1.08fr_.92fr]">
        <div className="panel p-5">
          <div className="flex flex-col justify-between gap-2 sm:flex-row sm:items-start">
            <div><div className="section-label">Xüsusiyyətlərin təsiri</div><p className="mt-1 text-[11px] text-[#87918b]">Hər parametrin cari qiymət ətrafında tam diapazon üzrə hesablanan fərqi</p></div>
            <span className="rounded bg-[#f4f3ee] px-2 py-1 text-[10px] font-medium text-[#78837d]">AZN fərqi</span>
          </div>
          <div className="mt-4 h-[220px]" data-testid="chart-feature-impact">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={impact} layout="vertical" margin={{ top: 3, right: 18, bottom: 0, left: 4 }}>
                <CartesianGrid stroke="#edeae3" horizontal={false} />
                <XAxis type="number" tickFormatter={v => `${Math.round(Number(v) / 1000)}k`} tick={{ fill: '#8c9690', fontSize: 10 }} axisLine={false} tickLine={false} />
                <YAxis type="category" dataKey="name" width={88} tick={{ fill: '#66746e', fontSize: 11 }} axisLine={false} tickLine={false} />
                <Tooltip formatter={(v: number) => [`${money(v)} ₼`, 'Təsir diapazonu']} cursor={{ fill: '#f6f7f3' }} contentStyle={{ border: '1px solid #e6e1d7', borderRadius: 7, fontSize: 11 }} />
                <Bar dataKey="magnitude" fill="#5b9484" radius={[0, 4, 4, 0]} barSize={15} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
        <div className="panel p-5">
          <div className="flex items-center justify-between gap-3">
            <div><div className="section-label">Model barədə</div><div className="mt-1 text-[11px] text-[#87918b]">Tədris təqdimatı üçün izah edilə bilən simulyasiya</div></div>
            <div className="rounded-md bg-[#fbf3e4] px-2.5 py-1.5 text-[10px] font-bold text-[#9b7440]">NÜMUNƏ METRİKLƏR</div>
          </div>
          <div className="mt-4 grid grid-cols-3 divide-x divide-[#ece8df] rounded-lg bg-[#faf9f6] py-3">
            <div className="px-3"><div className="text-[10px] text-[#8b948e]">R²</div><div data-testid="text-sample-r2" className="display-font mt-1 text-[19px] font-extrabold text-[#355f54]">94.2%</div></div>
            <div className="px-3"><div className="text-[10px] text-[#8b948e]">MAE</div><div data-testid="text-sample-mae" className="display-font mt-1 text-[16px] font-extrabold text-[#355f54]">~3 450 ₼</div></div>
            <div className="px-3"><div className="text-[10px] text-[#8b948e]">Məlumat</div><div data-testid="text-sample-records" className="display-font mt-1 text-[19px] font-extrabold text-[#355f54]">1 500</div></div>
          </div>
          <p className="mt-3 text-[10px] leading-[1.65] text-[#7e8983]">Göstərilən göstəricilər yalnız təqdimat üçün verilmiş nümunə metriklərdir, yoxlanılmış nəticə deyil. Bu panel real təlim keçmiş və ya istehsalata yerləşdirilmiş modeldən istifadə etmir. Qiymət sadələşdirilmiş qayda əsaslı simulyasiyadır.</p>
          <button type="button" data-testid="button-export-dataset" onClick={exportDataset} className="btn btn-outline mt-4 w-full"><ArrowDownToLine size={15} /> 1 500 sətirlik nümunə CSV-ni yüklə</button>
        </div>
      </section>

      <section className="panel mt-5 overflow-hidden">
        <div className="flex flex-col justify-between gap-3 border-b border-[#eeeae2] px-5 py-4 sm:flex-row sm:items-center">
          <div className="flex items-center gap-2.5"><div className="rounded-md bg-[#f0f3ef] p-2 text-[#53786d]"><Clock3 size={16} /></div><div><div className="section-label">Sessiya tarixçəsi</div><div data-testid="text-history-count" className="mt-1 text-[11px] text-[#87918b]">{history.length} proqnoz · yalnız bu sessiya ərzində saxlanılır</div></div></div>
          <div className="flex gap-2">
            <button type="button" data-testid="button-export-history" onClick={exportHistory} className="btn btn-outline px-3 py-2 text-[11px]"><Download size={14} /> İxrac et</button>
            <button type="button" data-testid="button-clear-history" onClick={() => { setHistory([]); setNotice('Sessiya tarixçəsi təmizləndi.'); window.setTimeout(() => setNotice(''), 2600); }} disabled={!history.length} className="btn btn-quiet border border-transparent px-2 py-2 text-[11px] disabled:cursor-not-allowed disabled:opacity-40"><Trash2 size={14} /> Təmizlə</button>
          </div>
        </div>
        {history.length ? <div className="history-scroll">
          <table className="history-table"><thead><tr><th>Vaxt</th><th>Ssenari</th><th>Sahə</th><th>Otaq</th><th>Zona</th><th>Mərtəbə</th><th>Qaraj</th><th>Proqnoz</th></tr></thead>
            <tbody>{history.map(row => <tr key={row.id} data-testid={`row-history-${row.id}`}><td className="text-[#718078]">{row.time}</td><td className="font-semibold text-[#42665b]">{row.preset || 'Əl ilə hesablanıb'}</td><td>{row.features.area} m²</td><td>{row.features.rooms}</td><td>{zones[row.features.zone]}</td><td>{row.features.floor}</td><td>{row.features.garage ? 'Var' : 'Yoxdur'}</td><td className="font-bold text-[#294d43]">{money(row.price)} ₼</td></tr>)}</tbody>
          </table>
        </div> : <div data-testid="empty-history" className="flex flex-col items-center px-5 py-8 text-center">
          <div className="mb-2 rounded-full bg-[#f3f3ed] p-2.5 text-[#88958e]"><BarChart3 size={19} /></div>
          <div className="text-[12px] font-semibold text-[#52635c]">Hələ proqnoz qeydə alınmayıb</div>
          <p className="mt-1 max-w-sm text-[11px] leading-5 text-[#8a948e]">Cari hesablamanı tarixçəyə əlavə edin və ya yuxarıdakı sürətli ssenarilərdən birini seçin.</p>
        </div>}
      </section>
      <footer className="mt-5 flex flex-col justify-between gap-2 border-t border-[#e3ded4] pt-4 text-[10px] text-[#929a94] sm:flex-row"><span>Ev qiymətlərinin proqnozlaşdırılması və analiz sistemi</span><span>Universitet təqdimatı üçün nümayiş versiyası</span></footer>
      <div aria-live="polite" data-testid="status-notice" className={`fixed bottom-4 left-1/2 z-10 -translate-x-1/2 rounded-lg bg-[#273f39] px-4 py-2.5 text-xs font-semibold text-white shadow-lg transition-opacity ${notice ? 'opacity-100' : 'pointer-events-none opacity-0'}`}>{notice}</div>
    </main>
  </div>;
}

export default App;
