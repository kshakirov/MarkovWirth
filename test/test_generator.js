import assert from "node:assert";
import {csv_async_generator} from "../lib/adapters/csv_async_generator.js"
import {OWNED,BORROWED} from "../lib/worker/shared_layout.js"
import { fileURLToPath } from 'node:url';

const fixture = fileURLToPath(new URL('./fixtures/test_4_buffers.csv', import.meta.url));

async function test_generator(){
    let borrowed =0,
	owned=0,
	other =0;
    for await (const cassette of csv_async_generator(fixture)) {
	assert(cassette.hasOwnProperty("tape"));
	assert(cassette.hasOwnProperty("data"));
	if(cassette.type==OWNED){
	    owned++;


	}
	else if(cassette.type==BORROWED)
	    borrowed++;
	else
	    other++;
    }
    assert(borrowed==7);
    assert(owned==5);
    assert(other==0);
}

await test_generator();
