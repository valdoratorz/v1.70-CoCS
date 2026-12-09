const PiranhaMessage = require('../../PiranhaMessage')

class KeepAliveOkMessage extends PiranhaMessage {
  constructor(client) {
    super()
    this.client = client
    this.id = 20108
  }
}

module.exports = KeepAliveOkMessage
