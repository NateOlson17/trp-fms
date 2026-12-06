import { useCallback, useEffect, useMemo, useState } from 'react';
import { View, StyleSheet, Text, TouchableOpacity, FlatList, ViewStyle, TextInput } from 'react-native';

import { COLORS, KeyVal } from '@/src/globals';

import Ionicons from '@expo/vector-icons/Ionicons';


type DropdownProps = {
  data: KeyVal[], 
  onSelect: (item: KeyVal, added: boolean) => void;
  placeholderText?: string;
  isDisabled?: boolean;
  style?: ViewStyle;
  searchEnabled: boolean;
  addEnabled?: boolean;
  expandLogic: false;
}

type DropdownPropsWithExpand = {
  data: KeyVal[];
  onSelect: (item: KeyVal, added: boolean) => void;
  placeholderText?: string;
  isDisabled?: boolean;
  style?: ViewStyle;
  searchEnabled: boolean;
  addEnabled?: boolean;
  expandLogic: true;
  name: string;
  onExpand: (name: string) => void;
  currentExpanded: string;
}

const Dropdown = (props: DropdownProps | DropdownPropsWithExpand) => {
  const {data, onSelect, placeholderText, isDisabled, style, searchEnabled, addEnabled, expandLogic} = props;
  const {name, onExpand, currentExpanded} = expandLogic ? props as DropdownPropsWithExpand : {};
  
  const [currentSelection, setCurrentSelection] = useState({key: placeholderText || '', val: null});
  const [expanded, setExpanded] = useState(false);
  const [typedText, setTypedText] = useState('');

  // useEffect(()=>{
  //   if (!props.data.map(item => item.key).includes(typedText)) {
  //     setTypedText('');
  //     setCurrentSelection({key: placeholderText || '', val: null});
  //     onSelect(currentSelection, false);
  //   }
  // }, [props.data]);

  if (expandLogic && expanded && currentExpanded !== name) setExpanded(false);

  const filteredDropdown = useMemo(() => {
    if (!typedText || (addEnabled && typedText === `Add "${currentSelection.val}"`)) return data;
    const normalizedText = typedText.toLowerCase();
    const filteredList = data.filter(item => item.key.toLowerCase().includes(normalizedText));
    const exactMatchIndex = filteredList.findIndex(item => item.key === typedText);
    if (exactMatchIndex >= 0) return [filteredList[exactMatchIndex], ...filteredList.slice(0, exactMatchIndex), ...filteredList.slice(exactMatchIndex + 1)];
    return addEnabled ? filteredList.concat([{key: `Add "${typedText}"`, val: typedText}]) : filteredList;
  }, [addEnabled, currentSelection.val, data, typedText]);

  const renderDropdownItem = useCallback(({item}: {item: KeyVal}) => (
    <TouchableOpacity onPress={() => {
      setCurrentSelection(item);
      setExpanded(false);
      onSelect(item, item.val === typedText);
      if (searchEnabled) setTypedText(item.key);
    }}>
      <View style={styles.listItem}>
        <Text style={{color: COLORS.WHITE}}>{item.key}</Text>
      </View>
    </TouchableOpacity>
  ), [onSelect, searchEnabled, typedText]);

  return (
    <View style={style}>
      <TouchableOpacity onPress={() => {if (!isDisabled) {setExpanded(!expanded); if (onExpand && name) onExpand(name);}}}>
        <View style={{...styles.textBox, borderColor: isDisabled ? COLORS.LIGHT_GRAY : COLORS.GOLD}}>
          {searchEnabled ? 
            <TextInput
              value={typedText}
              editable={!isDisabled}
              style={styles.selectedText}
              onChangeText={text => setTypedText(text)}
              onFocus={() => {setExpanded(true); if (onExpand && name) onExpand(name);}}
              placeholder={placeholderText}
              placeholderTextColor={COLORS.LIGHT_GRAY}
              returnKeyType={'done'}
              returnKeyLabel={'done'}
              keyboardAppearance={'dark'}
              maxLength={50}
              selectionColor={COLORS.GOLD}
            />
          :
            <TextInput
              value={currentSelection.key}
              editable={false}
              style={{...styles.selectedText, color: currentSelection.val ? COLORS.WHITE : COLORS.LIGHT_GRAY}}
            />
          }

          <Ionicons name={expanded ? 'caret-up-outline' : 'caret-down-outline'} color={isDisabled ? COLORS.LIGHT_GRAY : COLORS.GOLD} size={30} style={{marginLeft: 'auto'}}/>
        </View>
      </TouchableOpacity>  

      {expanded && 
        <View style={styles.listContainer}>
          {typedText && !filteredDropdown.length &&
            <View style={styles.listItem}>
              <Text style={{color: COLORS.WHITE, alignSelf: 'center'}}>NO MATCHES</Text>
            </View>
          }
          <FlatList
            data={filteredDropdown}
            renderItem={renderDropdownItem}
            ItemSeparatorComponent={() => <View style={styles.listSeparator}/>}
            keyExtractor={listItem => listItem.key}
            initialNumToRender={8}
            maxToRenderPerBatch={8}
            windowSize={5}
          />
        </View>
      } 
    </View>  
  )
}

const styles = StyleSheet.create({
  textBox: {
    backgroundColor: COLORS.BLACK,
    borderRadius: 3,
    borderWidth: 2,
    height: 40,
    flexDirection: 'row',
    padding: 4
  },

  selectedText: {
    color: COLORS.WHITE,
    fontWeight: 'bold',
    flex: 1
  },

  listSeparator: {
    height: 2,
    backgroundColor: COLORS.WEAK_BROWN,
    marginLeft: 6,
    marginRight: 6
  },

  listContainer: {
    borderRadius: 5,
    backgroundColor: COLORS.BLACK,
    borderColor: COLORS.WEAK_BROWN,
    borderWidth: 2,
    position: 'absolute',
    zIndex: 1,
    marginTop: 40,
    maxHeight: 200
  },

  listItem: {
    flex: 1,
    padding: 5
  }
});

export default Dropdown;