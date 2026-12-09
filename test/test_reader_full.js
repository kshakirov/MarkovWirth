import { WirthMarkovCsvReader} from "../lib/cassette/test_cassette_customer.js";
import { fileURLToPath } from 'node:url';
import assert from "node:assert";

import {
    BORROWED,OWNED
} from '../lib/worker/shared_layout.js';

const fixture = fileURLToPath(new URL('./fixtures/test_4_buffers.csv', import.meta.url));
const csv_reader = new WirthMarkovCsvReader(fixture);
let borrowed =0,
    owned=0,
    other =0;
csv_reader.on('data', (cassette)=> {

    assert(cassette.hasOwnProperty("tape"));
    assert(cassette.hasOwnProperty("data"));
    if(cassette.type==OWNED){
	owned++;
    }
    else if(cassette.type==BORROWED)
	borrowed++;
    else
	other++;
    if(cassette.type== BORROWED){
	csv_reader.releaseCassette();
    }

}).on('end',()=>{

    assert(borrowed==7);
    assert(owned==5);
    assert(other==0);
}).on('close',()=>{
    assert(borrowed==7);
    assert(owned==5);
    assert(other==0);
}).on('error',(e)=>{
    assert(e);
})
