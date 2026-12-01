import { WirthMarkovCsvReader} from "../lib/stream/reader/csv_reader.js";
import { fileURLToPath } from 'node:url';

import {
    BORROWED
} from '../lib/worker/shared_layout.js';

const fixture = fileURLToPath(new URL('./fixtures/test_4_buffers.csv', import.meta.url));
const csv_reader = new WirthMarkovCsvReader(fixture);

csv_reader.on('data', (chunk)=> {
    if(chunk.type== BORROWED){
	csv_reader.releaseCassette();
    }


				})
