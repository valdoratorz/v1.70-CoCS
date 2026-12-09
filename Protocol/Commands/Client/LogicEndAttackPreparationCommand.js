//CoC1.70 ARMv7 native decode at VM0x74fa0
class LogicEndAttackPreparationCommand {
  static type = 602

  static decode(stream) {
    const type = 602 //commandType
    const subTick = stream.readInt() //commandSubTick
    return { type, subTick }
  }

  static encode(stream, command) {
    stream.writeInt(command.subTick) //commandSubTick
  }
}

module.exports = LogicEndAttackPreparationCommand
