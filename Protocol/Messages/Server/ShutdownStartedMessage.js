const PiranhaMessage = require('../../PiranhaMessage')

//CoC1.70 ARMv7 native decode VM0x9ce8c
class ShutdownStartedMessage extends PiranhaMessage {
  constructor(client, fields = {}) {
    super()
    this.id = 20161
    this.client = client
    this.remainingSeconds = fields.remainingSeconds ?? 0
  }

  decode() {
    this.remainingSeconds = this.readInt() //remainingSeconds
  }

  encode() {
    this.writeInt(this.remainingSeconds) //remainingSeconds
  }
}

module.exports = ShutdownStartedMessage
