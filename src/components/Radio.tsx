import { useEffect, useState } from "react"
import { StyleSheet, Text, TouchableOpacity, View, ViewStyle } from "react-native";

import { checkObjEqual, COLORS, KeyVal } from "@/src/globals";


const Radio = ({data, onSelect, defaultOption, style}: {data: KeyVal[], onSelect: (option: KeyVal) => void, defaultOption: KeyVal, style?: ViewStyle}) => {
  const [currentSelection, setCurrentSelection] = useState(defaultOption);

  useEffect(() => setCurrentSelection(defaultOption), [defaultOption.key, defaultOption.val]);

  return (
    <View style={{...style, ...styles.wrapper}}>
      {data.map((item, index) =>
          <TouchableOpacity key={item.key} onPress={() => {onSelect(item); setCurrentSelection(item);}}>
            <View style={{...styles.itemContainer, 
              borderTopLeftRadius: !index ? 5 : 0, 
              borderBottomLeftRadius: !index ? 5 : 0,
              borderTopRightRadius: index === data.length - 1 ? 5 : 0,
              borderBottomRightRadius: index === data.length - 1 ? 5 : 0,
              borderColor: checkObjEqual(item, currentSelection) ? COLORS.GOLD : COLORS.WEAK_BROWN
            }}>
              <Text style={{fontWeight: 'bold', color: checkObjEqual(item, currentSelection) ? COLORS.WHITE : COLORS.LIGHT_GRAY}}>{item.key}</Text>
            </View>
          </TouchableOpacity>
        )}
    </View>
  )
}

const styles = StyleSheet.create({
  wrapper: {
    backgroundColor: COLORS.BLACK,
    borderRadius: 5,
    height: 30,
    flexDirection: 'row'
  },

  itemContainer: {
    padding: 5,
    borderWidth: 2,
    flex: 1
  },

  separator: {
    backgroundColor: COLORS.GOLD,
    height: 40,
    width: 5
  }
});

export default Radio;