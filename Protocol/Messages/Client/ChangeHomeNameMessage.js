const PiranhaMessage = require('../../PiranhaMessage')

//CoC1.70 ARMv7 native decode at VM0xa77fc
class ChangeHomeNameMessage extends PiranhaMessage {
  constructor(bytes) {
    super(bytes)
    this.id = 14108
  }

  decode() {
    this.name = this.readString() //name
    if (this.offset !== this.buffer.length) throw new Error('Unexpected home name payload')
  }

  encode() {
    this.writeString(this.name) //name
  }
}

module.exports = ChangeHomeNameMessage
