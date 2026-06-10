import React, { useState, useEffect, useMemo } from 'react';
import { 
  Download, 
  ExternalLink, 
  Search, 
  Users, 
  Laptop, 
  Building, 
  GraduationCap, 
  Filter,
  Calendar
} from 'lucide-react';

// --- STYLES FOR SKEUOMORPHISM ---
const skeuoStyles = `
  :root {
    --bg-color: #E0E5EC;
    --shadow-light: rgba(255, 255, 255, 0.7);
    --shadow-dark: rgba(163, 177, 198, 0.6);
    --text-main: #4A5568;
    --accent: #3182CE;
  }
  body {
    background-color: var(--bg-color);
    color: var(--text-main);
    font-family: 'Inter', system-ui, -apple-system, sans-serif;
  }
  .skeuo-bg {
    background-color: var(--bg-color);
  }
  .skeuo-outer {
    box-shadow: 9px 9px 16px var(--shadow-dark),
               -9px -9px 16px var(--shadow-light);
    border-radius: 24px;
    border: 1px solid rgba(255,255,255,0.2);
  }
  .skeuo-inner {
    box-shadow: inset 6px 6px 10px 0 var(--shadow-dark),
                inset -6px -6px 10px 0 var(--shadow-light);
    background-color: var(--bg-color);
    border-radius: 12px;
    border: none;
    outline: none;
  }
  .skeuo-button {
    background-color: var(--bg-color);
    box-shadow: 6px 6px 10px var(--shadow-dark),
               -6px -6px 10px var(--shadow-light);
    transition: all 0.2s ease;
    border-radius: 12px;
    font-weight: 600;
  }
  .skeuo-button:hover {
    color: var(--accent);
  }
  .skeuo-button:active {
    box-shadow: inset 4px 4px 8px var(--shadow-dark),
                inset -4px -4px 8px var(--shadow-light);
  }
  .skeuo-button-primary {
    background: linear-gradient(145deg, #348cdb, #2c76b8);
    color: white;
    box-shadow: 5px 5px 10px var(--shadow-dark),
               -5px -5px 10px var(--shadow-light);
  }
  .skeuo-button-primary:active {
    box-shadow: inset 4px 4px 8px rgba(0,0,0,0.3),
                inset -4px -4px 8px rgba(255,255,255,0.2);
  }
  
  /* Scrollbar styling for table */
  .custom-scrollbar::-webkit-scrollbar {
    height: 10px;
    width: 10px;
  }
  .custom-scrollbar::-webkit-scrollbar-track {
    background: var(--bg-color);
    box-shadow: inset 2px 2px 5px var(--shadow-dark);
    border-radius: 10px;
  }
  .custom-scrollbar::-webkit-scrollbar-thumb {
    background: #cbd5e1;
    border-radius: 10px;
  }
`;

// --- UTILS ---
// Simple robust CSV parser
function parseCSV(str) {
  const result = [];
  let row = [];
  let col = '';
  let inQuotes = false;
  for (let i = 0; i < str.length; i++) {
    let char = str[i];
    if (char === '"' && str[i + 1] === '"') {
      col += '"';
      i++;
    } else if (char === '"') {
      inQuotes = !inQuotes;
    } else if (char === ',' && !inQuotes) {
      row.push(col.trim());
      col = '';
    } else if (char === '\n' && !inQuotes) {
      row.push(col.trim());
      result.push(row);
      row = [];
      col = '';
    } else if (char !== '\r') {
      col += char;
    }
  }
  if (col || row.length > 0) {
    row.push(col.trim());
    result.push(row);
  }
  return result;
}

export default function App() {
  const [data, setData] = useState([]);
  const [headers, setHeaders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  // Filters State
  const [filterPPD, setFilterPPD] = useState('');
  const [filterTempat, setFilterTempat] = useState('');
  const [filterLatihan, setFilterLatihan] = useState('');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');

  const CSV_URL = "https://docs.google.com/spreadsheets/d/e/2PACX-1vTwcg1oWu559UbLlGnTgoxxnS_3a0oRmpBOyHB_9s-Xi7ltDtXF7jg3CTvWaoyreA/pub?output=csv";

  useEffect(() => {
    fetch(CSV_URL)
      .then(response => {
        if (!response.ok) throw new Error("Rangkaian bermasalah semasa memuat turun data.");
        return response.text();
      })
      .then(csvText => {
        const parsed = parseCSV(csvText);
        if (parsed.length > 0) {
          const rawHeaders = parsed[0];
          setHeaders(rawHeaders);
          
          const rowData = parsed.slice(1).map(row => {
            let obj = {};
            rawHeaders.forEach((h, i) => {
              obj[h] = row[i] || '';
            });
            return obj;
          }).filter(row => Object.values(row).some(val => val !== '')); // Remove empty rows
          
          setData(rowData);
        }
        setLoading(false);
      })
      .catch(err => {
        console.error(err);
        setError("Gagal memuat turun data dari Google Sheet. Sila pastikan pautan diterbitkan (published) dan boleh diakses.");
        setLoading(false);
      });
  }, []);

  // Extraction of unique values for dropdowns
  const uniquePPD = useMemo(() => [...new Set(data.map(item => item['PPD']).filter(Boolean))], [data]);
  const uniqueTempat = useMemo(() => [...new Set(data.map(item => item['NAMA SEKOLAH'] || item['TEMPAT BERTUGAS']).filter(Boolean))], [data]);
  const uniqueLatihan = useMemo(() => {
    // Find a column that might represent Latihan Diterima if exactly not named
    const latihanKey = headers.find(h => h.toUpperCase().includes('LATIHAN')) || '';
    return latihanKey ? [...new Set(data.map(item => item[latihanKey]).filter(Boolean))] : [];
  }, [data, headers]);

  // Apply Filters
  const filteredData = useMemo(() => {
    return data.filter(item => {
      let match = true;
      
      if (filterPPD && item['PPD'] !== filterPPD) match = false;
      
      const namaSekolah = item['NAMA SEKOLAH'] || item['TEMPAT BERTUGAS'];
      if (filterTempat && namaSekolah !== filterTempat) match = false;
      
      const latihanKey = headers.find(h => h.toUpperCase().includes('LATIHAN'));
      if (filterLatihan && latihanKey && item[latihanKey] !== filterLatihan) match = false;

      // Date Range Filtering (Attempt to find date columns if standard names aren't used)
      const mulaKey = headers.find(h => h.toUpperCase().includes('MULA'));
      const tamatKey = headers.find(h => h.toUpperCase().includes('TAMAT'));
      
      if (startDate && mulaKey && item[mulaKey]) {
        const itemDate = new Date(item[mulaKey]);
        const filterDate = new Date(startDate);
        if (itemDate < filterDate) match = false;
      }
      
      if (endDate && tamatKey && item[tamatKey]) {
        const itemDate = new Date(item[tamatKey]);
        const filterDate = new Date(endDate);
        if (itemDate > filterDate) match = false;
      }

      return match;
    });
  }, [data, filterPPD, filterTempat, filterLatihan, startDate, endDate, headers]);

  // Scorecard Metrics calculations
  const totalSekolah = new Set(filteredData.map(d => d['KOD SEKOLAH'] || d['NAMA SEKOLAH'])).size;
  const totalGuru = new Set(filteredData.map(d => d['NAMA GURU PENYELARAS ICT'])).size;
  const totalPeranti = filteredData.reduce((acc, curr) => {
    const val = parseInt(curr['PERANTI GURU'] || curr['PDP'], 10);
    return acc + (isNaN(val) ? 0 : val);
  }, 0);

  // Export to CSV Function
  const exportToExcel = () => {
    if (filteredData.length === 0) return;
    
    // Using defined headers or prompt headers
    const exportHeaders = headers.length > 0 ? headers : [
      "PDP", "PERANTI GURU", "PPD", "KOD SEKOLAH", "NAMA SEKOLAH", "PDT", 
      "NAMA GURU PENYELARAS ICT", "GRED", "EMEL", "NO TELEFON", "STATUS", 
      "NAMA PTIS SELIAAN", "EMAIL" // Removed duplicate NO TELEFON to avoid key conflicts, but mapped all
    ];

    let csvContent = exportHeaders.join(",") + "\n";
    
    filteredData.forEach(row => {
      const rowData = exportHeaders.map(header => {
        let val = row[header] || "";
        // Escape quotes and commas
        val = val.toString().replace(/"/g, '""');
        if (val.search(/("|,|\n)/g) >= 0) {
          val = `"${val}"`;
        }
        return val;
      });
      csvContent += rowData.join(",") + "\n";
    });

    const blob = new Blob(["\ufeff", csvContent], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement("a");
    const url = URL.createObjectURL(blob);
    link.setAttribute("href", url);
    link.setAttribute("download", "Maklumat_Guru_Penyelaras_ICT_Kuantan.csv");
    link.style.visibility = 'hidden';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className="min-h-screen skeuo-bg p-4 md:p-8">
      <style>{skeuoStyles}</style>

      {/* HEADER SECTION */}
      <div className="flex flex-col md:flex-row justify-between items-center mb-8 gap-6">
        <div className="text-center md:text-left">
          <h1 className="text-2xl md:text-3xl font-extrabold text-slate-700 drop-shadow-sm mb-2">
            MAKLUMAT GURU PENYELARAS ICT
          </h1>
          <p className="text-lg text-slate-500 font-medium">SEKOLAH-SEKOLAH DAERAH KUANTAN 2026</p>
        </div>
        
        <a 
          href="https://docs.google.com/forms/d/e/1FAIpQLScomOHO8AuIOi8zwogQdx_PH01ToDnTttrHHJxGzWyKbyJlMg/viewform" 
          target="_blank" 
          rel="noreferrer"
          className="skeuo-button skeuo-button-primary px-6 py-3 flex items-center gap-2 no-underline"
        >
          <ExternalLink size={20} />
          Daftar Latihan Guru
        </a>
      </div>

      {loading ? (
        <div className="flex justify-center items-center h-64 skeuo-outer">
          <div className="animate-pulse flex flex-col items-center">
            <div className="h-12 w-12 rounded-full border-4 border-blue-400 border-t-transparent animate-spin mb-4"></div>
            <p className="text-slate-500 font-semibold">Memuat turun data Google Sheet...</p>
          </div>
        </div>
      ) : error ? (
        <div className="p-8 skeuo-outer text-center text-red-500 font-semibold bg-red-50/50">
          {error}
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-8">
          
          {/* BENTO ROW 1: FILTERS */}
          <div className="skeuo-outer p-6 grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-6">
            <div className="flex items-center gap-2 col-span-1 md:col-span-2 xl:col-span-4 text-slate-600 mb-2 font-bold">
              <Filter size={20} />
              <h3>Tapisan Data (Filters)</h3>
            </div>
            
            <div className="flex flex-col gap-2">
              <label className="text-sm font-semibold text-slate-500">PPD</label>
              <select 
                className="skeuo-inner p-3 text-slate-700 w-full"
                value={filterPPD}
                onChange={e => setFilterPPD(e.target.value)}
              >
                <option value="">Semua PPD</option>
                {uniquePPD.map((ppd, i) => <option key={i} value={ppd}>{ppd}</option>)}
              </select>
            </div>

            <div className="flex flex-col gap-2">
              <label className="text-sm font-semibold text-slate-500">Tempat Bertugas</label>
              <select 
                className="skeuo-inner p-3 text-slate-700 w-full"
                value={filterTempat}
                onChange={e => setFilterTempat(e.target.value)}
              >
                <option value="">Semua Sekolah/Tempat</option>
                {uniqueTempat.map((tpt, i) => <option key={i} value={tpt}>{tpt}</option>)}
              </select>
            </div>

            <div className="flex flex-col gap-2">
              <label className="text-sm font-semibold text-slate-500">Julat Tarikh (Mula)</label>
              <div className="relative">
                <input 
                  type="date" 
                  className="skeuo-inner p-3 pl-10 text-slate-700 w-full"
                  value={startDate}
                  onChange={e => setStartDate(e.target.value)}
                />
                <Calendar size={16} className="absolute left-3 top-3.5 text-slate-400" />
              </div>
            </div>

            <div className="flex flex-col gap-2">
              <label className="text-sm font-semibold text-slate-500">Julat Tarikh (Tamat)</label>
              <div className="relative">
                <input 
                  type="date" 
                  className="skeuo-inner p-3 pl-10 text-slate-700 w-full"
                  value={endDate}
                  onChange={e => setEndDate(e.target.value)}
                />
                <Calendar size={16} className="absolute left-3 top-3.5 text-slate-400" />
              </div>
            </div>
          </div>

          {/* BENTO ROW 2: SCORECARDS */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            <div className="skeuo-outer p-6 flex flex-col items-center justify-center text-center">
              <div className="w-14 h-14 rounded-full skeuo-inner flex items-center justify-center text-blue-500 mb-4">
                <Building size={28} />
              </div>
              <h4 className="text-slate-500 font-semibold mb-1">Jumlah Sekolah / Tempat</h4>
              <p className="text-4xl font-extrabold text-slate-700">{totalSekolah}</p>
            </div>
            
            <div className="skeuo-outer p-6 flex flex-col items-center justify-center text-center">
              <div className="w-14 h-14 rounded-full skeuo-inner flex items-center justify-center text-green-500 mb-4">
                <Users size={28} />
              </div>
              <h4 className="text-slate-500 font-semibold mb-1">Jumlah Guru Penyelaras</h4>
              <p className="text-4xl font-extrabold text-slate-700">{totalGuru}</p>
            </div>

            <div className="skeuo-outer p-6 flex flex-col items-center justify-center text-center">
              <div className="w-14 h-14 rounded-full skeuo-inner flex items-center justify-center text-purple-500 mb-4">
                <Laptop size={28} />
              </div>
              <h4 className="text-slate-500 font-semibold mb-1">Jumlah Peranti Guru / PDP</h4>
              <p className="text-4xl font-extrabold text-slate-700">{totalPeranti}</p>
            </div>
          </div>

          {/* BENTO ROW 3: DATA TABLE */}
          <div className="skeuo-outer p-6 md:p-8 flex flex-col">
            <div className="flex flex-col md:flex-row justify-between items-center mb-6 gap-4">
              <h3 className="text-xl font-bold text-slate-700 flex items-center gap-2">
                <GraduationCap size={24} className="text-blue-500"/>
                Rekod Guru & Peranti
              </h3>
              
              <button 
                onClick={exportToExcel}
                className="skeuo-button px-5 py-2.5 text-slate-600 flex items-center gap-2 text-sm"
              >
                <Download size={18} />
                Muat Turun Excel (CSV)
              </button>
            </div>

            <div className="skeuo-inner p-2 overflow-hidden rounded-2xl">
              <div className="overflow-x-auto custom-scrollbar rounded-xl max-h-[500px]">
                <table className="w-full text-left border-collapse min-w-max">
                  <thead className="sticky top-0 bg-[#e0e5ec] z-10">
                    <tr>
                      <th className="p-4 font-semibold text-sm text-slate-600 border-b border-slate-300">#</th>
                      {headers.map((h, i) => (
                        <th key={i} className="p-4 font-semibold text-sm text-slate-600 border-b border-slate-300 whitespace-nowrap">
                          {h}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {filteredData.length > 0 ? (
                      filteredData.map((row, rowIndex) => (
                        <tr key={rowIndex} className="border-b border-slate-200/50 hover:bg-slate-100/30 transition-colors">
                          <td className="p-4 text-sm text-slate-500">{rowIndex + 1}</td>
                          {headers.map((h, colIndex) => (
                            <td key={colIndex} className="p-4 text-sm text-slate-600 whitespace-nowrap">
                              {row[h] || '-'}
                            </td>
                          ))}
                        </tr>
                      ))
                    ) : (
                      <tr>
                        <td colSpan={headers.length + 1} className="p-10 text-center text-slate-500 font-medium">
                          Tiada rekod dijumpai berdasarkan tapisan (filter) anda.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>
            <div className="mt-4 text-sm text-slate-500 text-right">
              Papar {filteredData.length} daripada {data.length} rekod.
            </div>
          </div>

        </div>
      )}
    </div>
  );
}