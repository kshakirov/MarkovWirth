import {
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
    READ_CHUNK_SIZE,
    WORKER_TURN,
} from '../worker/shared_layout.js'


export function makeClientCassette(sab, auxData) {

    const cassetteState  = new Int32Array(auxData, CASSETTE_STATE_OFFSET, 1);
    const dataOffset = new Int32Array(auxData, DATA_OFFSET_OFFSET, 1);
    const dataLength = new Int32Array(auxData, DATA_LENGTH_OFFSET, 1);
    const indexTapeOffset = new Int32Array(auxData, INDEX_TAPE_OFFSET_OFFSET, 1);
    const indexTapeLength = new Int32Array(auxData, INDEX_TAPE_LENGTH_OFFSET, 1);
   // const filenameLength = new Uint8Array(auxData, FILENAME_LENGTH_OFFSET, FILENAME_LENGTH_CAPACITY);
   // const filename = new Uint8Array(auxData, FILENAME_OFFSET, FILENAME_CAPACITY);
    let indexTape = new Int32Array(
	auxData,
	INDEX_TAPE_OFFSET,
	INDEX_TAPE_CAPACITY
    );

    const view = new Uint8Array(sab);       // один раз
    const buf = Buffer.from(view.buffer, view.byteOffset, view.byteLength)

    const publishCassette =function() {
	const state = Atomics.compareExchange(
	    cassetteState,
	    0,
	    WORKER_TURN,
	    MAIN_TURN
	);
	if(state === CANCEL_REQUESTED) return false;
	Atomics.notify(cassetteState, 0);
	Atomics.wait(cassetteState, 0, MAIN_TURN);
	return Atomics.load(cassetteState, 0) !== CANCEL_REQUESTED;
    }
    
    return {


	destroyCassete : function(){
	    Atomics.store(cassetteState,0,DESTROYED);
	    Atomics.notify(cassetteState);
	    console.log("Cassette destroyed");
	},
	waitMainProc: function(){
	    Atomics.wait(cassetteState, 0, MAIN_TURN);
	},
	processData: function(readBytesAcc, chunk_size,bufferIndex, itableIndex, bufferSize){
	    let bufferIsDone=false,itableIsDone=false;
	    let itableLength = INDEX_TAPE_CAPACITY;
	    if((bufferIsDone = (bufferSize - readBytesAcc < chunk_size)) || (itableIsDone = (itableLength - itableIndex < chunk_size))){
		if(bufferIsDone){
		    dataLength[0] = readBytesAcc - dataOffset[0];
		    if(itableLength - itableIndex < chunk_size){
			indexTapeLength[0] = itableIndex - indexTapeOffset[0];
			if(!publishCassette()){
			    cancelRequested = true;
			    //break; 
			}
			dataOffset[0] = 0;
			dataLength[0] = 0;
			indexTapeOffset[0] = 0;
			indexTapeLength[0] = 0;
			itableIndex=0;
			readBytesAcc = 0;
			bufferIndex = 0;

		    }else{
			indexTapeLength[0] = itableIndex - indexTapeOffset[0];
			if(publishCassette()){
			    indexTapeOffset[0] = itableIndex;
			    indexTapeLength[0] = 0;
			    dataOffset[0] = 0;
			    dataLength[0] = 0;
			    readBytesAcc = 0;
			    bufferIndex = 0;
			}else{
			    cancelRequested = true;
			    //break;
			}
		    }
		}else if(itableIsDone){
		    indexTapeLength[0] = itableIndex - indexTapeOffset[0];
		    dataLength[0] = bufferIndex - dataOffset[0];
		    if(!publishCassette()){
			cancelRequested = true;
			//break;
		    }
		    dataOffset[0]= bufferIndex;
		    dataLength[0] = 0;
		    indexTapeOffset[0] = 0;
		    indexTapeLength[0] = 0;
		    itableIndex=0;

		}
	    }
	
 	    return [readBytesAcc,bufferIndex, itableIndex];
	},
	flush: function(readBytesAcc, itableIndex){
	    console.log("Flushing ...");
	    dataLength[0] = readBytesAcc - dataOffset[0];
	    indexTapeLength[0] = itableIndex - indexTapeOffset[0];
	    publishCassette();

	}
    
}
}
