const PiranhaMessage = require('../../PiranhaMessage')

//CoC1.70 ARMv7 native decode at VM0xa86c0
class ServerErrorMessage extends PiranhaMessage {
  constructor(client, fields = {}) {
    super()
    this.id = 24115
    this.client = client
    this.message = fields.message ?? null
  }

  encode() {
    this.writeString(this.message) //message
  }

  decode() {
    this.message = this.readString() //message
  }
}

module.exports = ServerErrorMessage
