import React, { useCallback, useState } from 'react';
import { View, FlatList, Text, TouchableOpacity, Animated, useAnimatedValue, StyleSheet } from 'react-native';

import Gear from '@/src/models/Gear';

import GearCard from '@/src/components/InventoryScreenComponents/GearCard';

import globalStyles, { COLORS } from '@/src/globals';


const GearExpandable = React.memo(({data, name, currentExpanded, onExpand}: {data: Gear[], name: string, currentExpanded?: string, onExpand?: (name: string) => void}) => {
  const [expanded, setExpanded] = useState(false);

  const listScaleAnim = useAnimatedValue(0);
  if (expanded && currentExpanded && currentExpanded !== name) {setExpanded(false); listScaleAnim.setValue(0);} //force collapse if another GearExpandable is expanded
  
  let containsDamaged = data.some(gear => gear.serviceTickets.length);
  const renderGear = useCallback(({item}: {item: Gear}) => <GearCard gearItem={item}/>, []);

  return (
    <View>
      <TouchableOpacity style={{...styles.headerView, borderColor: data.length? (containsDamaged ? COLORS.RED : COLORS.GOLD) : COLORS.LIGHT_GRAY}} onPress={() => {
        if (expanded) {
          Animated.timing(listScaleAnim, {toValue: 0, duration: 400, useNativeDriver: true}).start(() => setExpanded(false));
        } else {
          setExpanded(true);
          if (onExpand) onExpand(name);
          Animated.timing(listScaleAnim, {toValue: 1, duration: 400, useNativeDriver: true}).start();
        }
      }}>
        <Text style={styles.headerText}>{name}</Text>
      </TouchableOpacity>

      {expanded &&
        <Animated.View style={{...styles.listContainer, transform: [{scaleY: listScaleAnim}]}}>
          {data.length ? 
            <FlatList
            data={data}
            renderItem={renderGear}
            keyExtractor={gearItem => gearItem.key}
            initialNumToRender={6}
            maxToRenderPerBatch={6}
            windowSize={5}
            removeClippedSubviews
            />
          :
            <View style={styles.emptyView}>
              <Text style={globalStyles.textInput}>NO MATCHES</Text>
            </View>
          }
        </Animated.View>
      }
    </View>
  )
})


const styles = StyleSheet.create({
  headerView: {
    ...globalStyles.border,
    margin: 4,
  },

  headerText: {
    padding: 5,
    margin: 'auto',
    color: COLORS.WHITE,
    fontWeight: 'bold'
  },

  listContainer: {
    paddingBottom: 30, 
    maxHeight: 270, 
    transformOrigin: 'top', 
  },

  emptyView: {
    ...globalStyles.border,
    padding: 5,
    margin: 10,
    alignItems: 'center',
    backgroundColor: COLORS.GRAY,
  }
});

export default GearExpandable;