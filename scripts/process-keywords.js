// Script to process keywords from Excel file
// Usage: node scripts/process-keywords.js

const XLSX = require('xlsx');
const fs = require('fs');
const path = require('path');

// Read the Excel file
const filePath = path.join(__dirname, '../零一筆試_關鍵字模擬數據.xlsx');
const workbook = XLSX.readFile(filePath);
const sheetName = workbook.SheetNames[0];
const worksheet = workbook.Sheets[sheetName];

// Convert to JSON
const data = XLSX.utils.sheet_to_json(worksheet, { header: 1 });

// Extract keywords (skip header row)
const keywords = data.slice(2).map(row => ({
  keyword: row[1],
  impressions: row[2],
  clicks: row[3],
  ctr: row[4],
  position: row[5],
  shouldExport: row[6] === 1 || row[6] === true
})).filter(item => item.keyword);

// Save as JSON
const outputPath = path.join(__dirname, '../public/keywords.json');
fs.writeFileSync(outputPath, JSON.stringify(keywords, null, 2));

console.log(`✅ Processed ${keywords.length} keywords`);
console.log(`📁 Output saved to: ${outputPath}`);
console.log('\nSample keywords:');
keywords.slice(0, 5).forEach((item, idx) => {
  console.log(`${idx + 1}. ${item.keyword} (Impressions: ${item.impressions})`);
});
