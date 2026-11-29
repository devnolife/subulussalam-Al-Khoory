import initialData from "../db/data-awal.json";
import { closePool, initialPasswordHash, transaction } from "../src/lib/db";
import { mergeSnapshot, type Snapshot } from "../src/lib/snapshot";

const PREVIEW = Symbol("pratinjau");

/**
 * Tambahkan isi db/data-awal.json yang belum ada ke database DATABASE_URL tanpa mengubah data yang sudah ada.
 * Tanpa --simpan, perubahan dibatalkan setelah dihitung sehingga hanya menjadi pratinjau.
 */
async function main() {
  const save = process.argv.includes("--simpan");
  const hash = await initialPasswordHash();
  let added: Awaited<ReturnType<typeof mergeSnapshot>> = {};
  try {
    await transaction(async (q) => {
      added = await mergeSnapshot(q, initialData as Snapshot, hash);
      if (!save) throw PREVIEW;
    });
  } catch (e) {
    if (e !== PREVIEW) throw e;
  }
  const list = Object.entries(added).map(([table, count]) => `${table} ${count}`);
  if (!list.length) {
    console.log("Tidak ada data baru: seluruh isi db/data-awal.json sudah ada di database.");
  } else if (save) {
    console.log(`Tersimpan. Baris yang ditambahkan: ${list.join(", ")}.`);
  } else {
    console.log(`Pratinjau, belum disimpan. Baris yang akan ditambahkan: ${list.join(", ")}.`);
    console.log("Jalankan lagi dengan --simpan untuk menyimpannya.");
  }
}

main()
  .catch((e) => {
    console.error(e);
    process.exitCode = 1;
  })
  .finally(closePool);
