const PiranhaMessage = require('../../PiranhaMessage')

//CoC1.70 ARMv7 native decode at VM0x9f0c0
class ChatToAllianceStreamMessage extends PiranhaMessage {
  constructor(bytes) {
    super(bytes)
    this.id = 14315
  }

  decode() {
    this.message = this.readString() //message
  }

  encode() {
    this.writeString(this.message) //message
  }
}

module.exports = ChatToAllianceStreamMessage
