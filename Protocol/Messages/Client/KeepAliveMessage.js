const PiranhaMessage = require('../../PiranhaMessage')

class KeepAliveMessage extends PiranhaMessage {
  constructor(bytes) {
    super(bytes)
    this.id = 10108
  }
}

module.exports = KeepAliveMessage
