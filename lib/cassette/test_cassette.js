function makeClientCassette(sab, aux_data) {
    const CASSETTE_STATE_OFFSET = 0;
    const DATA_OFFSET_OFFSET = 4;
    const DATA_LENGTH_OFFSET = 8;
    const INDEX_TAPE_OFFSET_OFFSET = 12;
    const INDEX_TAPE_LENGTH_OFFSET = 16;

    const FILENAME_LENGTH_OFFSET = 20;
    const FILENAME_OFFSET = 24;
    const INDEX_TAPE_OFFSET = 4096;
    const FILENAME_LENGTH_CAPACITY = 2;
    const FILENAME_CAPACITY = INDEX_TAPE_OFFSET - FILENAME_OFFSET;

    const DATA_BUFFER_CAPACITY = 64 * 1024;
    const READ_CHUNK_SIZE = 8 * 1024;
    const INDEX_TAPE_CAPACITY = 32 * 1024;

    const WORKER_TURN = 0;
    const MAIN_TURN = 1;
    const DESTROYED = 2;
    const CANCEL_REQUESTED = 3;

    const AUX_DATA_CAPACITY =
	  INDEX_TAPE_OFFSET +
	  INDEX_TAPE_CAPACITY * Int32Array.BYTES_PER_ELEMENT;

    const OWNED=0;
    const BORROWED=1;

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

    return {

	publishCassette : function() {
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
	},
	destroyCassete : function(){
	},
	waitMainProc: function(){
	},
	processData: function(readBytesAcc, chunk_size){
	    let bufferIsDone=false,itableIsDone=false;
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
	

	// if(!cancelRequested){
	//     dataLength[0] = readBytesAcc - dataOffset[0];
	//     indexTapeLength[0] = itableIndex - indexTapeOffset[0];
	//     publishCassette();
	// }

    }
    
}
}
