import { Worker } from 'worker_threads';
import  {Readable} from 'stream'
import {makeConsumerCassette} from "../cassette/cassette.js"
import {
    AUX_DATA_CAPACITY,
    DATA_BUFFER_CAPACITY,
    FILENAME_CAPACITY,
    FILENAME_LENGTH_CAPACITY,
    FILENAME_LENGTH_OFFSET,
    FILENAME_OFFSET
} from '../worker/shared_layout.js';

export class WirthMarkovCsvReader extends Readable {
    constructor(fileName, options) {
	super({...options, objectMode: true});
	const auxData = new SharedArrayBuffer(AUX_DATA_CAPACITY);
	const sab = new SharedArrayBuffer(DATA_BUFFER_CAPACITY);
	const filenameLength = new Uint8Array(auxData, FILENAME_LENGTH_OFFSET, FILENAME_LENGTH_CAPACITY);
	const filename = new Uint8Array(auxData, FILENAME_OFFSET, FILENAME_CAPACITY);
	this.cassette = makeConsumerCassette(sab,auxData);
	this.w = new Worker(new URL('../worker/csv_worker.js', import.meta.url), { workerData: { sab, auxData }});
	this.cassette.sendFileName(filename, filenameLength, fileName);
    }
    _read = async function(){
	let result = await this.cassette.receiveCassette()
	if(result && result.length > 0){
	    this.push(result[0]);
	    if(result.length == 2 && result[1]){
		this.push(result[1]);
	    }
	}else{
	    this.push(result);
	}
    }
    _destroy = function(error, callback){
	this.cassette.destroy(error, callback);
    }
    releaseCassette = function(){
	this.cassette.releaseCassette();
    }
}
