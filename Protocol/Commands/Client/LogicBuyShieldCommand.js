//CoC1.70 ARMv7 native decode at VM0xa668c
//The native decoder resolves shieldDataId against table selector 19, which uses global ID class 20.
class LogicBuyShieldCommand {
  static type = 522

  static decode(stream) {
    const type = 522 //commandType
    const shieldDataId = stream.readInt() //shieldDataId
    const subTick = stream.readInt() //commandSubTick
    return { type, shieldDataId, subTick }
  }

  static encode(stream, command) {
    stream.writeInt(command.shieldDataId) //shieldDataId
    stream.writeInt(command.subTick) //commandSubTick
  }
}

module.exports = LogicBuyShieldCommand
