//CoC1.70 ARMv7 native decode at VM0x75f70
class LogicSpeedUpUpgradeUnitCommand {
  static type = 517

  static decode(stream) {
    const type = 517 //commandType
    const id = stream.readInt() //id
    const subTick = stream.readInt() //commandSubTick
    return { type, id, subTick }
  }

  static encode(stream, command) {
    stream.writeInt(command.id) //id
    stream.writeInt(command.subTick) //commandSubTick
  }
}

module.exports = LogicSpeedUpUpgradeUnitCommand
