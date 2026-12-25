import React, { useCallback } from 'react';
import { View, FlatList, Text, TouchableOpacity, StyleSheet } from 'react-native';

import Gear from '@/src/models/Gear';

import GearCard from '@/src/components/InventoryScreenComponents/GearCard';

import globalStyles, { COLORS } from '@/src/globals';


const GearExpandable = React.memo(({data, name, currentExpanded, onExpand}: {data: Gear[], name: string, currentExpanded?: string, onExpand?: (name: string) => void}) => {
  const expanded = currentExpanded === name;
  
  let containsDamaged = data.some(gear => gear.serviceTickets.length);
  const renderGear = useCallback(({item}: {item: Gear}) => <GearCard gearItem={item}/>, []);

  return (
    <View style={styles.expandable}>
      <TouchableOpacity style={{...styles.headerView, borderColor: data.length? (containsDamaged ? COLORS.RED : COLORS.GOLD) : COLORS.LIGHT_GRAY}} onPress={() => onExpand?.(name)}>
        <Text style={styles.headerText}>{name}</Text>
      </TouchableOpacity>

      {expanded &&
        <View style={styles.listContainer}>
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
        </View>
      }
    </View>
  )
})


const styles = StyleSheet.create({
  expandable: {
    overflow: 'hidden'
  },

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
    maxHeight: 270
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