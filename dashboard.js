const ORIGINAL_CSV_URL = 'https://docs.google.com/spreadsheets/d/e/2PACX-1vQuBYf4DUestUbpzz_sQ0PQ6bqeFLy8oeKVGVFFVg0uDWh5n_ksBSrokZjlFT39FGwWkbMV-_r2TwB6/pub?gid=0&single=true&output=csv';

const PROXIES = [
    '', // Intento directo
    'https://corsproxy.io/?',
    'https://api.allorigins.win/raw?url=',
    'https://api.codetabs.com/v1/proxy/?quest='
];

let charts = {};
let allHeaders = [];
let allData = [];
let barrioColumnIndex = -1;


document.addEventListener('DOMContentLoaded', () => {
    Chart.defaults.font.family = "'Inter', sans-serif";
    fetchData();

    document.getElementById('refresh-btn').addEventListener('click', fetchData);
    
    // Wizard Navigation Logic
    document.querySelectorAll('.wizard-step').forEach(step => {
        step.addEventListener('click', () => {
            const target = step.getAttribute('data-target');
            document.querySelectorAll('.wizard-step').forEach(s => s.classList.remove('active'));
            step.classList.add('active');
            document.querySelectorAll('.dashboard-section').forEach(sec => sec.classList.remove('active'));
            document.getElementById(target).classList.add('active');
            window.scrollTo({ top: 0, behavior: 'smooth' });
        });
    });

    document.getElementById('barrio-filter').addEventListener('change', () => {
        if (allData.length > 0) {
            applyFilterAndProcess();
        }
    });
});

function applyFilterAndProcess() {
    const selectedBarrio = document.getElementById('barrio-filter').value;
    const filteredData = (selectedBarrio === 'todos') 
        ? allData 
        : allData.filter(row => row[barrioColumnIndex] === selectedBarrio);
    
    processDataInternal(allHeaders, filteredData);
}


async function fetchData() {
    const loader = document.getElementById('loader');
    const dashboard = document.getElementById('dashboard-data');
    loader.classList.remove('hidden');
    dashboard.classList.add('hidden');

    let csvText = null;
    let fallbackError = null;

    for (const proxy of PROXIES) {
        try {
            const url = proxy ? proxy + encodeURIComponent(ORIGINAL_CSV_URL) : ORIGINAL_CSV_URL;
            const response = await fetch(url);
            if (!response.ok) throw new Error(`HTTP ${response.status}`);
            csvText = await response.text();
            if (csvText.trim().startsWith('<')) throw new Error('Retornó HTML');
            break;
        } catch (err) {
            console.warn(`Proxy ${proxy || 'Directo'} falló:`, err.message);
            fallbackError = err;
        }
    }

    if (!csvText) {
        alert('Error de conexión. CORS bloqueado o sin internet.\nDetalle: ' + (fallbackError ? fallbackError.message : 'Unknown'));
        loader.classList.add('hidden');
        return;
    }

    Papa.parse(csvText, {
        header: false,
        skipEmptyLines: true,
        complete: function(results) {
            try {
                if (results.data.length < 2) throw new Error('CSV sin datos');
                allHeaders = results.data[0];
                allData = results.data.slice(1);
                barrioColumnIndex = findIndex(allHeaders, 'barrio');
                
                populateBarrioFilter(allData, barrioColumnIndex);
                
                applyFilterAndProcess();
                
                loader.classList.add('hidden');
                dashboard.classList.remove('hidden');
            } catch(err) {
                console.error('Error en processData:', err);
                alert('Error procesando datos: ' + err.message);
                loader.classList.add('hidden');
            }
        }
    });
}

function populateBarrioFilter(data, idx) {
    const filter = document.getElementById('barrio-filter');
    const currentValue = filter.value;
    
    // Solo repoblar si está vacío o si queremos refrescar (pero usualmente una vez basta)
    if (idx === -1) {
        filter.innerHTML = '<option value="todos">Columna Barrio no encontrada</option>';
        return;
    }

    const barrios = [...new Set(data.map(row => row[idx]).filter(b => b && b.trim() !== ''))].sort();
    
    let html = '<option value="todos">Todos los Barrios</option>';
    barrios.forEach(b => {
        html += `<option value="${b}" ${b === currentValue ? 'selected' : ''}>${b}</option>`;
    });
    filter.innerHTML = html;
}


function findIndex(headers, keyword) {
    return headers.findIndex(h => h && h.toLowerCase().includes(keyword.toLowerCase()));
}

function checkSi(val) {
    return val && val.toLowerCase().includes('sí');
}

function processDataInternal(headers, data) {
    const validData = data.filter(r => r[findIndex(headers, 'fecha')]);


    const colIdx = {
        fecha: findIndex(headers, 'fecha y hora'),
        encuestador: findIndex(headers, 'encuestador'),
        nombre: findIndex(headers, '2. nombre'),
        apellido: findIndex(headers, '3. apellido'),
        totalHogar: findIndex(headers, '6. ¿cuántas personas residen'),
        menores: findIndex(headers, '7. de las personas'),
        asisteEscuela: findIndex(headers, '7.b. los menores'),
        dniTodos: findIndex(headers, '8. ¿cuentan con dni'),
        dniFaltaCount: findIndex(headers, '8.a. especifique cuántos integrantes'),
        leerEscribir: findIndex(headers, '9. ¿hay personas mayores de 10'),
        asisSocial: findIndex(headers, '10. ¿algún integrante del hogar'),
        socialPrograma: findIndex(headers, '10.a. ¿qué programa?'),
        merendero: findIndex(headers, '11. ¿asiste algún integrante del hogar a un merendero'),
        comidas: findIndex(headers, '12. ¿qué comidas se consumen'),
        dispositivos: findIndex(headers, '13. ¿actualmente hay al menos un celular'),
        wifi: findIndex(headers, '14. ¿su hogar cuenta con conexión'),
        discapacidad: findIndex(headers, '15. ¿reside alguna persona con discapacidad'),
        discapaTipo: findIndex(headers, '15.a. ¿qué tipo de discapacidad'),
        discapaCUD: findIndex(headers, '15.b. ¿tiene certificado'),
        discapaMuni: findIndex(headers, '15.c. ¿participa de alguna actividad'),
        mayores60: findIndex(headers, '16. ¿en el hogar residen personas de 60'),
        jubilacion: findIndex(headers, '16.a. ¿reciben alguna jubilación'),
        centroJubi: findIndex(headers, '16.b. ¿asisten a algún centro'),
        centroJubiNombre: findIndex(headers, '16.c. indique el nombre'),
        embarazo: findIndex(headers, '17. ¿hay alguna persona embarazada'),
        vacunasNiños: findIndex(headers, '18. los niños residentes'),
        caps: findIndex(headers, '19. ¿asisten a algún centro de atención'),
        capsNombre: findIndex(headers, '19.a. indique a qué centro'),
        cronicas: findIndex(headers, '20. ¿alguien posee alguna enfermedad'),
        consumos: findIndex(headers, '21. ¿hay alguna persona con consumo'),
        mascotas: findIndex(headers, '22. ¿tienen mascotas'),
        mascoRabia: findIndex(headers, '22.a. ¿tienen colocada la vacuna'),
        mascoCastrados: findIndex(headers, '22.b. ¿están castrados'),
        alumb: findIndex(headers, '23.1'),
        basura: findIndex(headers, '23.2'),
        limpieza: findIndex(headers, '23.3'),
        baches: findIndex(headers, '23.4'),
        riego: findIndex(headers, '23.5')
    };

    const totalSurveys = validData.length;
    let counts = {
        totalPeople: 0, totalMenores: 0, householdsWithMinors: 0,
        dniCompleto: 0, dniFaltaSum: 0,
        asisEscuela: 0, hasMenoresEscuela: 0, noSabeLeer: 0,
        asistenciaSocial: 0, merenderoCount: 0, fullComidas: 0,
        wifiCount: 0, dispositivoCount: 0,
        discapaCount: 0, cudCount: 0, muniDiscapa: 0,
        mayoresCount: 0, jubiladosCount: 0, centroJubiCount: 0,
        embarazoCount: 0, vacunasCount: 0, asisCaps: 0, cronicaCount: 0, consumoCount: 0,
        mascotasCount: 0, rabiaCount: 0, castradosCount: 0
    };

    let maps = {
        surveyors: {}, programasSociales: {}, centrosSalud: {}, discapacidades: {}, centrosJubilados: {}
    };

    // Estructura para servicios (Stacked Bar)
    const categoriasServicio = ['Muy bien', 'Bien', 'Mal', 'Muy mal', 'Ns/Nc'];
    let serviciosStats = {
        'Alumbrado': {}, 'Basura': {}, 'Desmalezado y Limpieza': {}, 'Calles': {}, 'Riego': {}
    };
    Object.keys(serviciosStats).forEach(k => {
        categoriasServicio.forEach(cat => serviciosStats[k][cat] = 0);
        serviciosStats[k].total = 0;
    });

    validData.forEach(row => {
        const p = parseInt(row[colIdx.totalHogar]) || 0;
        const m = parseInt(row[colIdx.menores]) || 0;
        counts.totalPeople += p;
        counts.totalMenores += m;
        if (m > 0) counts.householdsWithMinors++;
        
        let srv = row[colIdx.encuestador] || 'Desconocido';
        maps.surveyors[srv] = (maps.surveyors[srv] || 0) + 1;

        if (checkSi(row[colIdx.dniTodos])) counts.dniCompleto++;
        counts.dniFaltaSum += parseInt(row[colIdx.dniFaltaCount]) || 0;

        if (checkSi(row[colIdx.asisteEscuela])) counts.asisEscuela++;
        if (row[colIdx.asisteEscuela] && (row[colIdx.asisteEscuela].toLowerCase().includes('sí') || row[colIdx.asisteEscuela].toLowerCase().includes('no'))) counts.hasMenoresEscuela++;
        if (checkSi(row[colIdx.leerEscribir])) counts.noSabeLeer++;

        if (checkSi(row[colIdx.asisSocial])) counts.asistenciaSocial++;
        if (row[colIdx.socialPrograma]) {
            let prog = row[colIdx.socialPrograma].split(',')[0].trim();
            maps.programasSociales[prog] = (maps.programasSociales[prog] || 0) + 1;
        }
        if (checkSi(row[colIdx.merendero])) counts.merenderoCount++;
        if (row[colIdx.comidas] && row[colIdx.comidas].includes('Desayuno') && row[colIdx.comidas].includes('Almuerzo') && row[colIdx.comidas].includes('Merienda') && row[colIdx.comidas].includes('Cena')) counts.fullComidas++;

        if (checkSi(row[colIdx.wifi])) counts.wifiCount++;
        if (checkSi(row[colIdx.dispositivos])) counts.dispositivoCount++;

        if (checkSi(row[colIdx.discapacidad])) {
            counts.discapaCount++;
            if (checkSi(row[colIdx.discapaCUD])) counts.cudCount++;
            if (checkSi(row[colIdx.discapaMuni])) counts.muniDiscapa++;
            if (row[colIdx.discapaTipo]) {
                let t = row[colIdx.discapaTipo];
                maps.discapacidades[t] = (maps.discapacidades[t] || 0) + 1;
            }
        }

        if (checkSi(row[colIdx.mayores60])) {
            counts.mayoresCount++;
            if (checkSi(row[colIdx.jubilacion])) counts.jubiladosCount++;
            if (checkSi(row[colIdx.centroJubi])) {
                counts.centroJubiCount++;
                if (row[colIdx.centroJubiNombre]) {
                    let cj = row[colIdx.centroJubiNombre];
                    maps.centrosJubilados[cj] = (maps.centrosJubilados[cj] || 0) + 1;
                }
            }
        }

        if (checkSi(row[colIdx.embarazo])) counts.embarazoCount++;
        if (checkSi(row[colIdx.vacunasNiños])) counts.vacunasCount++;
        if (checkSi(row[colIdx.caps])) {
            counts.asisCaps++;
            if (row[colIdx.capsNombre]) {
                let c = row[colIdx.capsNombre];
                maps.centrosSalud[c] = (maps.centrosSalud[c] || 0) + 1;
            }
        }
        if (checkSi(row[colIdx.cronicas])) counts.cronicaCount++;
        if (checkSi(row[colIdx.consumos])) counts.consumoCount++;

        if (checkSi(row[colIdx.mascotas])) {
            counts.mascotasCount++;
            if (checkSi(row[colIdx.mascoRabia])) counts.rabiaCount++;
            if (checkSi(row[colIdx.mascoCastrados])) counts.castradosCount++;
        }

        // Procesar Servicios
        // Procesar Servicios con lógica de exclusión para evitar solapamientos (ej: 'Muy bien' vs 'Bien')
        const processServ = (idx, key) => {
            let val = (row[idx] || '').trim().toLowerCase();
            if (!val) return;

            let finalCat = 'Ns/Nc';
            if (val.includes('muy bien') || val.includes('muy bueno')) finalCat = 'Muy bien';
            else if (val.includes('muy mal') || val.includes('muy malo')) finalCat = 'Muy mal';
            else if (val === 'bien' || val === 'bueno') finalCat = 'Bien';
            else if (val === 'mal' || val === 'malo') finalCat = 'Mal';
            else finalCat = 'Ns/Nc';

            if (serviciosStats[key][finalCat] !== undefined) {
                serviciosStats[key][finalCat]++;
                serviciosStats[key].total++;
            }
        };
        processServ(colIdx.alumb, 'Alumbrado');
        processServ(colIdx.basura, 'Basura');
        processServ(colIdx.limpieza, 'Desmalezado y Limpieza');
        processServ(colIdx.baches, 'Calles');
        processServ(colIdx.riego, 'Riego');
    });

    // Update DOM KPIs
    document.getElementById('kpi-hogar-total').innerText = totalSurveys;
    document.getElementById('kpi-hogar-personas').innerText = counts.totalPeople;
    document.getElementById('kpi-hogar-promedio').innerText = totalSurveys > 0 ? (counts.totalPeople / totalSurveys).toFixed(1) : 0;
    document.getElementById('kpi-hogar-escuela').innerText = counts.hasMenoresEscuela > 0 ? Math.round((counts.asisEscuela/counts.hasMenoresEscuela)*100)+'% ('+counts.asisEscuela+')' : 'N/A';
    
    document.getElementById('kpi-identidad-completa').innerText = totalSurveys > 0 ? Math.round((counts.dniCompleto/totalSurveys)*100)+'% ('+counts.dniCompleto+')' : '0%';
    document.getElementById('kpi-identidad-falta').innerText = counts.dniFaltaSum;
    
    document.getElementById('kpi-educacion-escuela').innerText = counts.hasMenoresEscuela > 0 ? Math.round((counts.asisEscuela/counts.hasMenoresEscuela)*100)+'% ('+counts.asisEscuela+')' : 'N/A';
    document.getElementById('kpi-educacion-leer').innerText = totalSurveys > 0 ? Math.round((counts.noSabeLeer/totalSurveys)*100)+'% ('+counts.noSabeLeer+')' : '0%';
    
    document.getElementById('kpi-social-asistencia').innerText = totalSurveys > 0 ? Math.round((counts.asistenciaSocial/totalSurveys)*100)+'% ('+counts.asistenciaSocial+')' : '0%';
    document.getElementById('kpi-social-merenderos').innerText = totalSurveys > 0 ? Math.round((counts.merenderoCount/totalSurveys)*100)+'% ('+counts.merenderoCount+')' : '0%';
    document.getElementById('kpi-social-comidas').innerText = totalSurveys > 0 ? Math.round((counts.fullComidas/totalSurveys)*100)+'% ('+counts.fullComidas+')' : '0%';
    
    document.getElementById('kpi-conectividad-wifi').innerText = totalSurveys > 0 ? Math.round((counts.wifiCount/totalSurveys)*100)+'% ('+counts.wifiCount+')' : '0%';
    document.getElementById('kpi-conectividad-dispositivos').innerText = totalSurveys > 0 ? Math.round((counts.dispositivoCount/totalSurveys)*100)+'% ('+counts.dispositivoCount+')' : '0%';
    
    document.getElementById('kpi-discapacidad-reside').innerText = totalSurveys > 0 ? Math.round((counts.discapaCount/totalSurveys)*100)+'% ('+counts.discapaCount+')' : '0%';
    document.getElementById('kpi-discapacidad-cud').innerText = counts.discapaCount > 0 ? Math.round((counts.cudCount/counts.discapaCount)*100)+'% ('+counts.cudCount+')' : '0%';
    document.getElementById('kpi-discapacidad-municipal').innerText = counts.discapaCount > 0 ? Math.round((counts.muniDiscapa/counts.discapaCount)*100)+'% ('+counts.muniDiscapa+')' : '0%';
    
    document.getElementById('kpi-mayores-reside').innerText = totalSurveys > 0 ? Math.round((counts.mayoresCount/totalSurveys)*100)+'% ('+counts.mayoresCount+')' : '0%';
    document.getElementById('kpi-mayores-jubilacion').innerText = counts.mayoresCount > 0 ? Math.round((counts.jubiladosCount/counts.mayoresCount)*100)+'% ('+counts.jubiladosCount+')' : '0%';
    document.getElementById('kpi-mayores-centro').innerText = counts.mayoresCount > 0 ? Math.round((counts.centroJubiCount/counts.mayoresCount)*100)+'% ('+counts.centroJubiCount+')' : '0%';
    
    document.getElementById('kpi-salud-caps').innerText = totalSurveys > 0 ? Math.round((counts.asisCaps/totalSurveys)*100)+'% ('+counts.asisCaps+')' : '0%';
    document.getElementById('kpi-salud-vacunas').innerText = counts.householdsWithMinors > 0 ? Math.round((counts.vacunasCount/counts.householdsWithMinors)*100)+'% ('+counts.vacunasCount+')' : '0%';
    document.getElementById('kpi-salud-cronicas').innerText = totalSurveys > 0 ? Math.round((counts.cronicaCount/totalSurveys)*100)+'% ('+counts.cronicaCount+')' : '0%';
    
    document.getElementById('kpi-zoonosis-mascotas').innerText = totalSurveys > 0 ? Math.round((counts.mascotasCount/totalSurveys)*100)+'% ('+counts.mascotasCount+')' : '0%';
    document.getElementById('kpi-zoonosis-rabia').innerText = counts.mascotasCount > 0 ? Math.round((counts.rabiaCount/counts.mascotasCount)*100)+'% ('+counts.rabiaCount+')' : '0%';
    document.getElementById('kpi-zoonosis-castrados').innerText = counts.mascotasCount > 0 ? Math.round((counts.castradosCount/counts.mascotasCount)*100)+'% ('+counts.castradosCount+')' : '0%';

    renderAllCharts(counts, maps, totalSurveys, serviciosStats);
}

function renderAllCharts(counts, maps, total, srv) {
    const c = { 
        blue: '#009DE0', green: '#00C96B', orange: '#f97316', purple: '#8b5cf6', 
        grey: '#cbd5e1', teal: '#14b8a6', red: '#ef4444', redDark: '#b91c1c', greenDark: '#15803d' 
    };

    drawChart('chart-hogar-etaria', 'doughnut', ['Adultos', 'Menores'], [counts.totalPeople - counts.totalMenores, counts.totalMenores], [c.blue, c.orange]);
    drawChart('chart-identidad-dni', 'pie', ['DNI Completo', 'Faltante'], [counts.dniCompleto, total - counts.dniCompleto], [c.green, c.red]);
    drawChart('chart-educacion-asistencia', 'doughnut', ['Asisten', 'No Asisten'], [counts.asisEscuela, Math.max(0, counts.hasMenoresEscuela - counts.asisEscuela)], [c.orange, c.grey]);
    drawChart('chart-educacion-leer', 'pie', ['Saben leer/escr', 'No saben'], [total - counts.noSabeLeer, counts.noSabeLeer], [c.purple, c.grey]);
    drawBar('chart-social-programas', maps.programasSociales, c.green);
    drawChart('chart-social-comedores', 'pie', ['Van a comedor', 'No van'], [counts.merenderoCount, total - counts.merenderoCount], [c.orange, c.grey]);
    drawChart('chart-conectividad-brecha', 'bar', ['Wi-Fi', 'Dispositivos'], [Math.round(counts.wifiCount/total*100), Math.round(counts.dispositivoCount/total*100)], c.purple, true);
    drawBar('chart-discapacidad-tipos', maps.discapacidades, c.teal);
    drawChart('chart-discapacidad-participacion', 'doughnut', ['Participan Muni', 'No participan'], [counts.muniDiscapa, Math.max(0, counts.discapaCount - counts.muniDiscapa)], [c.green, c.grey]);
    drawChart('chart-mayores-jubilacion', 'pie', ['Con Jubilación', 'Sin'], [counts.jubiladosCount, Math.max(0, counts.mayoresCount - counts.jubiladosCount)], [c.green, c.grey]);
    drawChart('chart-mayores-centros', 'doughnut', ['Asisten Centro', 'No'], [counts.centroJubiCount, Math.max(0, counts.mayoresCount - counts.centroJubiCount)], [c.orange, c.grey]);
    drawBar('chart-mayores-nombres', maps.centrosJubilados, c.blue);
    drawBar('chart-salud-centros', maps.centrosSalud, c.red);
    drawChart('chart-salud-vacunacion', 'doughnut', ['Con Vacuna', 'Faltante'], [counts.vacunasCount, Math.max(0, counts.householdsWithMinors - counts.vacunasCount)], [c.teal, c.grey]);
    drawChart('chart-salud-embarazo', 'pie', ['Embarazadas', 'Sin registro'], [counts.embarazoCount, total - counts.embarazoCount], [c.red, c.grey]);
    drawChart('chart-zoonosis-tenencia', 'bar', ['Rabia', 'Castrados'], [counts.rabiaCount, counts.castradosCount], c.green);

    // Section Servicios (Stacked Bar)
    const srvLabels = Object.keys(srv);
    const categorias = ['Muy bien', 'Bien', 'Mal', 'Muy mal', 'Ns/Nc'];
    const srvColors = [c.greenDark, c.green, c.orange, c.red, c.grey];
    
    // Preparar datasets
    const datasets = categorias.map((cat, i) => {
        return {
            label: cat,
            data: srvLabels.map(l => {
                let count = srv[l][cat];
                let t = srv[l].total;
                return t > 0 ? Math.round((count/t)*100) : 0;
            }),
            backgroundColor: srvColors[i]
        };
    });

    drawStackedBar('chart-servicios-evaluacion', srvLabels, datasets);
}

function drawStackedBar(id, labels, datasets) {
    const ctx = document.getElementById(id).getContext('2d');
    if (charts[id]) charts[id].destroy();
    charts[id] = new Chart(ctx, {
        type: 'bar',
        data: { labels: labels, datasets: datasets },
        options: {
            responsive: true, maintainAspectRatio: false,
            plugins: { legend: { position: 'top' } },
            scales: {
                x: { stacked: true },
                y: { stacked: true, beginAtZero: true, max: 100, ticks: { callback: v => v+'%' } }
            }
        }
    });
}

function drawChart(id, type, labels, data, colors, isPct = false) {
    const ctx = document.getElementById(id).getContext('2d');
    if (charts[id]) charts[id].destroy();
    charts[id] = new Chart(ctx, {
        type: type,
        data: { labels: labels, datasets: [{ data: data, backgroundColor: colors, borderWidth: 0, borderRadius: type==='bar'?6:0 }] },
        options: {
            responsive: true, maintainAspectRatio: false,
            plugins: { legend: { position: 'bottom', display: type!=='bar' } },
            scales: type === 'bar' ? { y: { beginAtZero: true, max: isPct?100:undefined, ticks: { callback: v => isPct ? v+'%' : v } } } : {}
        }
    });
}

function drawBar(id, map, color) {
    const sorted = Object.entries(map).sort((a,b) => b[1]-a[1]).slice(0, 8);
    drawChart(id, 'bar', sorted.map(i=>i[0]), sorted.map(i=>i[1]), color);
}


