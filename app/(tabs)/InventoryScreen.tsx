import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { TouchableOpacity, View, StyleSheet, useAnimatedValue, Animated, TextInput } from 'react-native';

import Ionicons from '@expo/vector-icons/Ionicons';

import Gear from '@/src/models/Gear';
import ServiceTicket from '@/src/models/ServiceTicket';

import GearExpandable from '@/src/components/InventoryScreenComponents/GearExpandable';
import AddGearModal from '@/src/components/InventoryScreenComponents/AddGearModal';
import AddTicketModal from '@/src/components/InventoryScreenComponents/AddTicketModal';
import FilterGearModal, { getDefaultGearFilters, GearFilters } from '@/src/components/InventoryScreenComponents/FilterGearModal';

import globalStyles, { checkObjEqual, COLORS, dateToLocalTrunc, useMasterGear } from '@/src/globals';


const filterGear = (arr: Gear[], filters: GearFilters, defaultFilters: GearFilters, searchText: string) => {
  const applied = (prop: keyof GearFilters) => (filters[prop] !== defaultFilters[prop]) //determine if prop has been changed from default

  const numberInRange = (num: number, prop: 'avgPurchaseCost' | 'rentalCost' | 'powerDraw' | 'qtyOwned') => (
    !applied(prop) || (num >= filters[prop].low && num <= filters[prop].high) //determine if filter is unapplied or (applied and value within filter)
  )

  const dateInRange = (dateList: number[]) => ( //determine if filter is unapplied or (applied and value within filter)
    !applied('purchaseDate') || dateList.some(date => (
      dateToLocalTrunc(date) >= dateToLocalTrunc(filters.purchaseDate.low) && dateToLocalTrunc(date) <= dateToLocalTrunc(filters.purchaseDate.high)
    ))
  )

  const serviceTicketsMatch = (tickets: ServiceTicket[]) => ( //determine if filter is applied or both serviceTicket statuses are shown or (item has service tickets and those with service tickets are shown) or (item does not have service tickets and items without service tickets are shown)
    !applied('hasServiceTickets') || filters.hasServiceTickets === 'ALL' || (filters.hasServiceTickets === 'Y' && tickets.length) || (filters.hasServiceTickets === 'N' && !tickets.length)
  )

  const locationsMatch = (locations: string[]) => (!applied('locations') || filters.locations.some(filterLoc => locations.includes(filterLoc))) //determine if filter is unapplied or some location filter matches any location of the item

  if (!searchText && checkObjEqual(filters, defaultFilters)) return arr; //pass unfiltered array if no filters or search applied
  return arr.filter(gearItem => (
    (!searchText || gearItem.name.toUpperCase().includes(searchText.toUpperCase())) && //pass items matching search text
    (checkObjEqual(filters, defaultFilters) || ( //do not check filters if no filters are applied
      numberInRange(gearItem.avgPurchaseCost, 'avgPurchaseCost') &&
      numberInRange(gearItem.rentalCost, 'rentalCost') &&
      numberInRange(gearItem.powerDraw, 'powerDraw') &&
      numberInRange(gearItem.qtyOwned, 'qtyOwned') &&
      dateInRange(gearItem.purchaseDates.map(item => item.date)) &&
      serviceTicketsMatch(gearItem.serviceTickets) &&
      locationsMatch(gearItem.locations.map(item => item.location))
    ))
  ))
}

const copyGearFilters = (filters: GearFilters): GearFilters => ({...filters})



const InventoryScreen = () => {
  const gear = useMasterGear();

  const [addModalVisible, setAddModalVisible] = useState(false);
  const [ticketModalVisible, setTicketModalVisible] = useState(false);
  const [filterModalVisible, setFilterModalVisible] = useState(false);
  const [searchBarVisible, setSearchBarVisible] = useState(false); 
  const [currentExpanded, setCurrentExpanded] = useState(''); //track current expanded GearExpandable to force all others closed
  const [searchText, setSearchText] = useState('');

  const [gearRevision, setGearRevision] = useState(0);
  const defaultFilters = useMemo(() => getDefaultGearFilters(gear), [gear, gearRevision]);
  const [filters, setFilters] = useState<GearFilters>(() => copyGearFilters(defaultFilters));
  const gearBeforeAdd = useRef(gear);
  const resetFiltersAfterAdd = useRef(false);
  const recalculateAfterAdd = useRef(false);

  useEffect(() => {
    const gearChanged = gear !== gearBeforeAdd.current;
    if (gearChanged) gearBeforeAdd.current = gear;

    if (resetFiltersAfterAdd.current && (gearChanged || recalculateAfterAdd.current)) {
      resetFiltersAfterAdd.current = false;
      recalculateAfterAdd.current = false;
      setFilters(copyGearFilters(defaultFilters));
    }
  }, [defaultFilters, gear]);

  const [searchShifted, setSearchShifted] = useState(false); //search bar shifts up when keyboard visible
  const searchShift = useAnimatedValue(0);

  const onExpand = useCallback((name: string) => setCurrentExpanded(name), []);
  const infrastructure = useMemo(() => filterGear(gear.infrastructure, filters, defaultFilters, searchText), [gear.infrastructure, filters, defaultFilters, searchText]);
  const laserFixtures = useMemo(() => filterGear(gear.laserFixtures, filters, defaultFilters, searchText), [gear.laserFixtures, filters, defaultFilters, searchText]);
  const lxFixtures = useMemo(() => filterGear(gear.lxFixtures, filters, defaultFilters, searchText), [gear.lxFixtures, filters, defaultFilters, searchText]);
  const sfx = useMemo(() => filterGear(gear.sfx, filters, defaultFilters, searchText), [gear.sfx, filters, defaultFilters, searchText]);
  const showControl = useMemo(() => filterGear(gear.showControl, filters, defaultFilters, searchText), [gear.showControl, filters, defaultFilters, searchText]);
  const cable = useMemo(() => filterGear(gear.cable, filters, defaultFilters, searchText), [gear.cable, filters, defaultFilters, searchText]);

  return(
    <View style={globalStyles.screenWrapper}>
      <View style={styles.gearExpandableContainer}>
        <GearExpandable name='INFRASTRUCTURE' currentExpanded={currentExpanded} onExpand={onExpand} data={infrastructure}/>
        <GearExpandable name='LASER FIXTURES' currentExpanded={currentExpanded} onExpand={onExpand} data={laserFixtures}/>
        <GearExpandable name='LX FIXTURES' currentExpanded={currentExpanded} onExpand={onExpand} data={lxFixtures}/>
        <GearExpandable name='SFX' currentExpanded={currentExpanded} onExpand={onExpand} data={sfx}/>
        <GearExpandable name='SHOW CONTROL' currentExpanded={currentExpanded} onExpand={onExpand} data={showControl}/>
        <GearExpandable name='CABLE' currentExpanded={currentExpanded} onExpand={onExpand} data={cable}/>
      </View>

      <View style={styles.bottomBar}>
        {searchBarVisible &&
          <Animated.View style={{...styles.searchBar,transform: [{translateY: searchShift}]}}>
            <View style={styles.searchField}>
              <TextInput
                value={searchText}
                style={styles.searchText}
                onChangeText={text => setSearchText(text)}
                onFocus={() => {
                  setSearchShifted(true);
                  Animated.timing(searchShift, {toValue: -67, duration: 300, useNativeDriver: true}).start();
                }}
                onEndEditing={() => {
                  setSearchShifted(false);
                  Animated.timing(searchShift, {toValue: 0, duration: 300, useNativeDriver: true}).start();
                }}
                placeholder={'SEARCH'}
                placeholderTextColor={COLORS.LIGHT_GRAY}
                returnKeyType={'done'}
                returnKeyLabel={'done'}
                keyboardAppearance={'dark'}
                maxLength={50}
                selectionColor={COLORS.GOLD}
              />

              {searchText && 
                <TouchableOpacity onPress={() => setSearchText('')} style={styles.clearSearch}>
                  <Ionicons name={'close-circle'} color={COLORS.LIGHT_GRAY} size={24}/>
                </TouchableOpacity>
              }
            </View>

            {!searchShifted &&
              <TouchableOpacity onPress={() => setFilterModalVisible(true)}>
                <Ionicons name={'filter'} color={checkObjEqual(filters, defaultFilters) ? COLORS.GOLD : COLORS.GREEN} size={35}/>
              </TouchableOpacity>
            }
          </Animated.View>
        }

        <View style={styles.actionButtonBar}>
          <TouchableOpacity onPress={() => setSearchBarVisible(!searchBarVisible)} style={styles.actionButton}>
            <Ionicons name={'search'} color={!searchText && checkObjEqual(filters, defaultFilters) ? COLORS.GOLD : COLORS.GREEN} size={65}/>
          </TouchableOpacity>
          <TouchableOpacity onPress={() => setAddModalVisible(true)} style={styles.actionButton}>
            <Ionicons name={'add-circle-outline'} color={COLORS.GOLD} size={100}/>
          </TouchableOpacity>
          <TouchableOpacity onPress={() => setTicketModalVisible(true)} style={styles.actionButton}>
            <Ionicons name={'build-outline'} color={COLORS.GOLD} size={65}/>
          </TouchableOpacity>
        </View>
      </View>

      {addModalVisible && <AddGearModal
        gear={gear}
        onClose={() => setAddModalVisible(false)}
        onGearAdded={isNewItem => {
          resetFiltersAfterAdd.current = true;
          if (!isNewItem) {
            recalculateAfterAdd.current = true;
            setGearRevision(revision => revision + 1);
          }
        }}
      />}
      {ticketModalVisible && <AddTicketModal gear={gear} onClose={() => setTicketModalVisible(false)}/>}
      {filterModalVisible && <FilterGearModal gear={gear} currFilters={filters} onClose={(newFilters) => {setFilterModalVisible(false); setFilters(newFilters);}} onReset={() => setFilters(copyGearFilters(defaultFilters))}/>}
    </View>
  )
}


const styles = StyleSheet.create({
  bottomBar: {
    marginTop: 'auto'
  },

  searchBar: {
    flexDirection: 'row',
    marginLeft: 5,
    marginRight: 5,
    marginBottom: 3
  },

  searchText: {
    color: COLORS.WHITE,
    fontWeight: 'bold',
    flex: 1
  },

  searchField: {
    ...globalStyles.border,
    backgroundColor: COLORS.BLACK,
    height: 40,
    flexDirection: 'row',
    flex: 1,
    marginRight: 5,
    paddingLeft: 5
  },

  clearSearch: {
    marginTop: 'auto',
    marginBottom: 'auto',
    marginRight: 10
  },

  actionButton: {
    marginBottom: 20,
    alignSelf: 'center',
    marginLeft: 20,
    marginRight: 20
  },

  actionButtonBar: {
    height: 123,
    flexDirection: 'row',
    justifyContent: 'space-between'
  },

  gearExpandableContainer: {
    flex: 2.5, 
    maxHeight: 340, 
    paddingBottom: 100, 
    alignContent: 'flex-start'
  }
});

export default InventoryScreen;