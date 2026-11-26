const $ = (id) => document.getElementById(id);
const money = (cents) => (cents / 100).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
const parseCents = (value) => {
  const raw = String(value ?? '').trim().replace(/R\$\s?/gi, '').replace(/\s/g, '');
  if (!raw) return null;
  const normalized = raw.includes(',') ? raw.replace(/\./g, '').replace(',', '.') : raw;
  const n = Number(normalized.replace(/[^0-9+\-.]/g, ''));
  return Number.isFinite(n) ? Math.round(n * 100) : null;
};
function parseEntries(text) {
  return text.split(/\r?\n/).map((line, index) => ({ line, index })).filter(({line}) => line.trim()).map(({line,index}) => {
    const fields = line.split(/[;\t|]/).map(x => x.trim());
    let value = null, valueIndex = -1;
    for (let i = fields.length - 1; i >= 0; i--) { const cents = parseCents(fields[i]); if (cents !== null) { value = cents; valueIndex = i; break; } }
    if (value === null && fields.length === 1) value = parseCents(fields[0]);
    if (value === null) return null;
    const date = fields.length > 2 ? fields[0] : '';
    const label = fields.length > 2 ? fields.slice(1, valueIndex).filter(Boolean).join(' · ') || `Linha ${index + 1}` : fields.length > 1 ? fields.slice(0, valueIndex).filter(Boolean).join(' · ') || `Linha ${index + 1}` : `Linha ${index + 1}`;
    return { id: index, label, date, value, original: line.trim() };
  }).filter(Boolean);
}
function getGridEntries() { return [...document.querySelectorAll('#entriesBody tr')].map((row,index) => { const inputs=[...row.querySelectorAll('input')]; const value=parseCents(inputs[2]?.value); if(value===null)return null; return {id:index,label:inputs[1]?.value.trim()||`Linha ${index+1}`,date:inputs[0]?.value.trim()||'',value,originalIndex:index}; }).filter(Boolean).slice(0,500); }
function addRow(data={}) { const row=document.createElement('tr'); row.innerHTML=`<td><input aria-label="Data" placeholder="dd/mm/aaaa" value="${data.date||''}"></td><td><input aria-label="Histórico" placeholder="Descrição" value="${data.history||''}"></td><td><input aria-label="Valor" inputmode="decimal" placeholder="0,00" value="${data.value||''}"></td><td><button type="button" class="remove-row" aria-label="Remover linha">×</button></td>`; row.querySelector('.remove-row').addEventListener('click',()=>{row.remove();updateCount();}); row.querySelectorAll('input').forEach(input=>input.addEventListener('input',updateCount)); $('entriesBody').appendChild(row); }
function updateCount() { const n=getGridEntries().length; $('entryCount').textContent=`${n} lançamento${n===1?'':'s'} reconhecido${n===1?'':'s'}`; }
function importBulk() { const rows=parseEntries($('bulkInput').value).slice(0,500); $('entriesBody').innerHTML=''; rows.forEach(item=>addRow({date:item.date,history:item.label,value:(item.value/100).toLocaleString('pt-BR',{minimumFractionDigits:2})})); for(let i=rows.length;i<Math.min(rows.length+3,500);i++)addRow(); updateCount(); }
const escapeHtml = (value) => String(value ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
let lastTableText = '';
function buildResultTable(results) {
  const rows = [['Data', 'Histórico', 'Valor']];
  results.forEach(combo => combo.forEach(item => rows.push([item.date || '', item.label || '', (item.value / 100).toLocaleString('pt-BR',{minimumFractionDigits:2})])));
  lastTableText = rows.map(row => row.join('\t')).join('\n');
  const html = rows.slice(1).map(row => `<tr>${row.map(cell => `<td>${escapeHtml(cell)}</td>`).join('')}</tr>`).join('');
  return `<div class="result-actions"><span id="copyStatus" class="copy-status"></span><button id="copyResults" class="copy-button">Copiar tabela para o Excel</button></div><div class="result-table-wrap"><table class="result-table"><thead><tr>${rows[0].map(cell => `<th>${cell}</th>`).join('')}</tr></thead><tbody>${html}</tbody></table></div>`;
}
function solve(items, target, tolerance, maxResults) {
  const sorted = items.map((item, i) => ({...item, originalIndex: i})).sort((a,b) => Math.abs(b.value) - Math.abs(a.value));
  const results = [], chosen = [], started = performance.now(); let visited = 0, timedOut = false;
  const maxMs = Math.min(3500, 800 + sorted.length * 9);
  function dfs(pos, sum) {
    if (results.length >= maxResults) return;
    visited++;
    if (visited % 2000 === 0 && performance.now() - started > maxMs) { timedOut = true; return; }
    if (Math.abs(sum - target) <= tolerance) { results.push([...chosen].sort((a,b) => a.originalIndex - b.originalIndex)); return; }
    if (pos >= sorted.length) return;
    const remaining = sorted.slice(pos).reduce((acc, x) => acc + Math.max(0, x.value), 0);
    if (target >= 0 && sum > target + tolerance && sorted[pos].value >= 0) return;
    if (sum + remaining < target - tolerance) return;
    const item = sorted[pos]; chosen.push(item); dfs(pos + 1, sum + item.value); chosen.pop();
    dfs(pos + 1, sum);
  }
  dfs(0, 0);
  return { results, timedOut, visited };
}
function render() {
  const items = getGridEntries();
  const target = parseCents($('target').value), tolerance = parseCents($('tolerance').value) ?? 0, maxResults = Number($('maxResults').value);
  $('results').classList.remove('hidden'); const body = $('resultBody');
  if (target === null || !items.length) { $('resultMeta').textContent = ''; body.innerHTML = '<div class="empty"><strong>Quase lá.</strong>Informe um valor procurado e cole pelo menos um lançamento válido.</div>'; return; }
  $('solveButton').disabled = true; $('solveButton').querySelector('span').textContent = 'Calculando…';
  setTimeout(() => {
    const out = solve(items, target, tolerance, maxResults); $('solveButton').disabled = false; $('solveButton').querySelector('span').textContent = 'Buscar combinações';
    $('resultMeta').textContent = `${out.results.length} combinação${out.results.length === 1 ? '' : 'ões'} encontrada${out.results.length === 1 ? '' : 's'}`;
    if (!out.results.length) { body.innerHTML = '<div class="empty"><strong>Nenhuma combinação encontrada.</strong>Tente aumentar a tolerância ou confira se os valores foram colados no formato correto.</div>'; return; }
    body.innerHTML = buildResultTable(out.results) + (out.timedOut ? '<div class="notice">A busca atingiu o limite de segurança para manter a página responsiva. As combinações encontradas até aqui foram exibidas; reduza os lançamentos ou aumente o valor procurado para uma busca mais ampla.</div>' : '');
    $('copyResults').addEventListener('click', async () => { try { await navigator.clipboard.writeText(lastTableText); $('copyStatus').textContent = 'Tabela copiada. Cole no Excel com Ctrl+V.'; } catch { $('copyStatus').textContent = 'Não foi possível copiar automaticamente; selecione a tabela e copie.'; } });
  }, 30);
}
$('addRow').addEventListener('click',()=>{if(document.querySelectorAll('#entriesBody tr').length<500)addRow();});
$('importRows').addEventListener('click',importBulk);
$('solveButton').addEventListener('click', render);
$('target').addEventListener('keydown', e => { if (e.key === 'Enter') render(); });
for(let i=0;i<6;i++)addRow(); updateCount();
