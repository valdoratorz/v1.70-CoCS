const LoginOkMessage = require('../Protocol/Messages/Server/LoginOkMessage')
const OwnHomeDataMessage = require('../Protocol/Messages/Server/OwnHomeDataMessage')
const EndClientTurnMessage = require('../Protocol/Messages/Client/EndClientTurnMessage')

function payload(Packet, account) {
  const message = new Packet(null, account)
  message.encode()
  return message.buffer.subarray(0, message.offset)
}

function commands(raw) {
  const message = new EndClientTurnMessage(raw)
  message.decode()
  return message
}

module.exports = {
  login: (account) => payload(LoginOkMessage, account),
  ownHome: (account) => payload(OwnHomeDataMessage, account),
  commands
}
