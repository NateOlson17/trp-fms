import { useState } from 'react';
import { StyleSheet, View, Text, TextInput } from 'react-native';

import RNDateTimePicker from '@react-native-community/datetimepicker';

import Event from '@/src/models/Event';
import Technician from '@/src/models/Technician'

import GenericModal from '@/src/components/GenericModal'
import Dropdown from '@/src/components/Dropdown';

import globalStyles, { COLORS, KeyVal, STD_OPTIONS } from '@/src/globals';
import Radio from '@/src/components/Radio';

const AddEventModal = ({techs, onClose}: {techs: Technician[], onClose: () => void}) => {
  const [newEvent, setNewEvent] = useState<Partial<Event>>(() => {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    return {startDate: today.getTime(), endDate: today.getTime()};
  });
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const todayTimestamp = today.getTime();
  const startDate = newEvent.startDate ?? todayTimestamp;
  const endDate = newEvent.endDate ?? startDate;

  return (
    <GenericModal
      title='ADD EVENT'
      onClose={onClose}
      onSubmit={async () => {await new Event(newEvent as Event).pushToDB();}}
      submitValidated={!!(
        newEvent.name &&
        newEvent.client &&
        newEvent.location &&
        newEvent.manager &&
        newEvent.contact &&
        newEvent.contactInfo &&
        (/^\d{10}$/.test(newEvent.contactInfo) || newEvent.contactInfo.includes('@'))
      )}
    >
      <Dropdown
        data={techs.map(tech => ({key: tech.name, val: tech}))}
        onSelect={(item: KeyVal) => setNewEvent({...newEvent, manager: (item.val as Technician).key})}
        placeholderText={'MANAGER'}
        style={{...globalStyles.dropdown, width: 160, alignSelf: 'center'}}
        searchEnabled={true}
        expandLogic={false}
      />

      <View style={{...globalStyles.modalField, ...globalStyles.modalFieldSize, width: 160, alignSelf: 'center'}}>
        <TextInput
          style={{...globalStyles.textInput, ...globalStyles.modalFieldSize, marginRight: 'auto', width: 140}}
          onChangeText={text => setNewEvent({...newEvent, name: text})}
          placeholder={'NAME'}
          placeholderTextColor={COLORS.LIGHT_GRAY}
          returnKeyType={'done'}
          returnKeyLabel={'done'}
          contextMenuHidden
          blurOnSubmit
          keyboardAppearance={'dark'}
          maxLength={50}
          selectionColor={COLORS.GOLD}
        />
      </View>
      <View style={{...globalStyles.modalField, ...globalStyles.modalFieldSize, width: 160, alignSelf: 'center'}}>
        <TextInput
          style={{...globalStyles.textInput, ...globalStyles.modalFieldSize, marginRight: 'auto', width: 140}}
          onChangeText={text => setNewEvent({...newEvent, location: text})}
          placeholder={'LOCATION'}
          placeholderTextColor={COLORS.LIGHT_GRAY}
          returnKeyType={'done'}
          returnKeyLabel={'done'}
          contextMenuHidden
          blurOnSubmit
          keyboardAppearance={'dark'}
          maxLength={50}
          selectionColor={COLORS.GOLD}
        />
      </View>

      <View style={{...globalStyles.modalField, ...globalStyles.modalFieldSize, width: 160, alignSelf: 'center'}}>
        <TextInput
          style={{...globalStyles.textInput, ...globalStyles.modalFieldSize, marginRight: 'auto', width: 140}}
          onChangeText={text => setNewEvent({...newEvent, client: text})}
          placeholder={'CLIENT'}
          placeholderTextColor={COLORS.LIGHT_GRAY}
          returnKeyType={'done'}
          returnKeyLabel={'done'}
          contextMenuHidden
          blurOnSubmit
          keyboardAppearance={'dark'}
          maxLength={50}
          selectionColor={COLORS.GOLD}
        />
      </View>

      <View style={{flexDirection: 'row'}}>
        <View style={{...globalStyles.modalField, ...globalStyles.modalFieldSize, width: 145}}>
          <TextInput
            style={{...globalStyles.textInput, ...globalStyles.modalFieldSize, marginRight: 'auto', width: 125}}
            onChangeText={text => setNewEvent({...newEvent, contact: text})}
            placeholder={'CONTACT'}
            placeholderTextColor={COLORS.LIGHT_GRAY}
            returnKeyType={'done'}
            returnKeyLabel={'done'}
            contextMenuHidden
            blurOnSubmit
            keyboardAppearance={'dark'}
            maxLength={50}
            selectionColor={COLORS.GOLD}
          />
        </View>
        <View style={{...globalStyles.modalField, ...globalStyles.modalFieldSize, width: 145}}>
          <TextInput
            style={{...globalStyles.textInput, ...globalStyles.modalFieldSize, marginRight: 'auto', width: 125}}
            onChangeText={text => setNewEvent({...newEvent, contactInfo: text})}
            placeholder={'CONTACT INFO'}
            placeholderTextColor={COLORS.LIGHT_GRAY}
            returnKeyType={'done'}
            returnKeyLabel={'done'}
            contextMenuHidden
            blurOnSubmit
            keyboardAppearance={'dark'}
            maxLength={50}
            selectionColor={COLORS.GOLD}
          />
        </View>
      </View>

      <View style={styles.pickerWrapper}>
        <View>
          <Text style={styles.label}>START</Text>
          <RNDateTimePicker
            value={new Date(startDate)}
            minimumDate={new Date(todayTimestamp)}
            onValueChange={(event, date) => {
              if (!date) return;
              const selectedStart = new Date(date.getFullYear(), date.getMonth(), date.getDate()).getTime();
              if (selectedStart < todayTimestamp) return;
              setNewEvent(current => ({
                ...current,
                startDate: selectedStart,
                endDate: (current.endDate ?? selectedStart) < selectedStart ? selectedStart : current.endDate
              }));
            }}
            textColor={COLORS.GOLD}
            accentColor={COLORS.GOLD}
            themeVariant='dark'
          />
        </View>
        <View>
          <Text style={styles.label}>END</Text>
          <RNDateTimePicker 
            value={new Date(endDate)}
            minimumDate={new Date(Math.max(todayTimestamp, startDate))}
            onValueChange={(event, date) => {
              if (!date) return;
              const selectedEnd = new Date(date.getFullYear(), date.getMonth(), date.getDate()).getTime();
              if (selectedEnd < Math.max(todayTimestamp, startDate)) return;
              setNewEvent(current => ({...current, endDate: selectedEnd}));
            }}
            textColor={COLORS.GOLD}
            accentColor={COLORS.GOLD}
            themeVariant='dark'
          />
        </View>
      </View>
      
      <Radio
        data={STD_OPTIONS.locations}
        onSelect={option => setNewEvent({...newEvent, shop: option.val})}
        defaultOption={{key: 'CO', val: 'CO'}}
        style={{margin: 'auto'}}
      />
    </GenericModal>
  )
}

const styles = StyleSheet.create({
  pickerWrapper: {
    flexDirection: 'row',
    justifyContent: 'space-evenly'
  },

  label: {
    fontWeight: 'bold',
    color: COLORS.WHITE,
    margin: 'auto',
    marginTop: 10,
    marginBottom: 10
  }
});

export default AddEventModal;