import {csv_async_generator} from "../lib/worker/csv_async_generator.js"
import { fileURLToPath } from 'node:url';

const fixture = fileURLToPath(new URL('./fixtures/test_4_buffers.csv', import.meta.url));

async function test_generator(){
    for await (const cassete of csv_async_generator(fixture)) {}
}

test_generator();
