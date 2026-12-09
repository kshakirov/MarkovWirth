import { Worker } from 'worker_threads';
import  {Readable} from 'stream'
import {makeCustomerCassette} from "./test_cassette.js"
import {
    AUX_DATA_CAPACITY,
    CANCEL_REQUESTED,
    CASSETTE_STATE_OFFSET,
    DATA_BUFFER_CAPACITY,
    DATA_LENGTH_OFFSET,
    DATA_OFFSET_OFFSET,
    DESTROYED,
    FILENAME_CAPACITY,
    FILENAME_LENGTH_CAPACITY,
    FILENAME_LENGTH_OFFSET,
    FILENAME_OFFSET,
    INDEX_TAPE_CAPACITY,
    INDEX_TAPE_LENGTH_OFFSET,
    INDEX_TAPE_OFFSET,
    INDEX_TAPE_OFFSET_OFFSET,
    MAIN_TURN,
    WORKER_TURN,
    OWNED,
    BORROWED
} from '../worker/shared_layout.js';

export class WirthMarkovCsvReader extends Readable {
    constructor(fileName, options) {
	super({...options, objectMode: true});
	const auxData = new SharedArrayBuffer(AUX_DATA_CAPACITY);
	const sab = new SharedArrayBuffer(DATA_BUFFER_CAPACITY);
	const filenameLength = new Uint8Array(auxData, FILENAME_LENGTH_OFFSET, FILENAME_LENGTH_CAPACITY);
	const filename = new Uint8Array(auxData, FILENAME_OFFSET, FILENAME_CAPACITY);
	this.cassette = makeCustomerCassette(sab,auxData);
	let w = new Worker('./lib/cassette/test_cassette_worker.js', { workerData: { sab, auxData }});
	this.cassette.sendFileName(filename, filenameLength, fileName);
    }
    _read = async function(){
	let result = await this.cassette.processData()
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
