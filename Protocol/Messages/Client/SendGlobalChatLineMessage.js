const PiranhaMessage = require('../../PiranhaMessage')

//CoC1.70 ARMv7 native decode at VM0xa6ef4
class SendGlobalChatLineMessage extends PiranhaMessage {
  constructor(bytes) {
    super(bytes)
    this.id = 14715
  }

  decode() {
    this.message = this.readString() //message
  }

  encode() {
    this.writeString(this.message) //message
  }
}

module.exports = SendGlobalChatLineMessage
